import { createClient } from 'npm:@supabase/supabase-js@2'
import {
  type CarePulse, type Entry, indiaDay, INSTRUCTIONS, isTranslated, modelInput, type Period, periodStart,
  readTranslation, SCHEMA, translateInstructions, TRANSLATION_SCHEMA, translationInput, writeUp,
} from './core.ts'

// Tried in turn while a model is busy, slow or fails. Busy spells are often short.
const ATTEMPTS = ['gemini-3.5-flash-lite', 'gemini-helium', 'gemini-3.5-flash-lite']

export type Config = {
  url: string
  publishableKey: string
  secretKey: string
  geminiKey: string | undefined
  geminiFetch?: typeof fetch
}

/** Returns the model's JSON text, or null if no model could answer. */
export async function askGemini(system_instruction: string, input: string, schema: object, config: Config): Promise<string | null> {
  if (!config.geminiKey) {
    console.error('CarePulse: GEMINI_API_KEY is not set')
    return null
  }
  for (const model of ATTEMPTS) {
    try {
      const response = await (config.geminiFetch ?? fetch)('https://generativelanguage.googleapis.com/v1beta/interactions', {
        method: 'POST',
        headers: { 'x-goog-api-key': config.geminiKey, 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(8_000),
        body: JSON.stringify({
          model,
          system_instruction,
          input,
          // Ask Google not to keep the request for later turns.
          store: false,
          generation_config: { thinking_level: 'low' },
          response_format: { type: 'text', mime_type: 'application/json', schema },
        }),
      })
      if (!response.ok) {
        // The status is enough to debug with; bodies could echo journal text.
        console.error('CarePulse:', model, 'answered', response.status)
        await response.body?.cancel()
        continue
      }
      const { steps } = await response.json()
      const output = steps?.findLast((step: { type: string }) => step.type === 'model_output')
      const text = output?.content?.map((part: { text?: string }) => part.text ?? '').join('')
      if (text) return text
      console.error('CarePulse:', model, 'returned no text')
    } catch (error) {
      console.error('CarePulse:', model, 'failed', error instanceof Error ? error.name : '')
    }
  }
  return null
}

export function createHandler(config: Config) {
  return async (request: Request): Promise<Response> => {
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': request.headers.get('Access-Control-Request-Headers') ?? '*',
    }
    const reply = (status: number, body: unknown) => Response.json(body, { status, headers: cors })
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })

    const authorization = request.headers.get('Authorization')
    if (request.method !== 'POST' || !authorization) return reply(401, { error: 'Please log in first.' })

    const input = await request.json().catch(() => null)
    const circleId = input?.circle_id
    const period = input?.period as Period
    const language = input?.language
    if (typeof circleId !== 'string' || !/^[0-9a-f-]{36}$/i.test(circleId) || !['daily', 'weekly'].includes(period)) {
      return reply(400, { error: 'Unknown circle or period.' })
    }
    if (language !== undefined && !isTranslated(language)) return reply(400, { error: 'Unknown language.' })

    // Everything is read as the person asking, so the access rules decide what
    // they can summarise. An outsider sees no members and stops here.
    const options = { auth: { persistSession: false, autoRefreshToken: false } }
    const asCaller = createClient(config.url, config.publishableKey, {
      ...options,
      global: { headers: { Authorization: authorization } },
    })
    const members = await asCaller
      .from('circle_members')
      .select('user_id, role, profile:profiles!circle_members_user_id_fkey(full_name)')
      .eq('circle_id', circleId)
    if (members.error || !members.data.length) return reply(403, { error: 'You can’t see this circle.' })

    const now = new Date()
    const start = periodStart(period, now)

    if (language) {
      // Translates the summary already saved, which the person asking can read.
      const summary = await asCaller.from('carepulse_summaries').select('content, generated_at')
        .eq('circle_id', circleId).eq('period', period).eq('period_start', indiaDay(start)).maybeSingle()
      if (summary.error) return reply(500, { error: 'The summary could not be read.' })
      const pulse = summary.data?.content as CarePulse | undefined
      if (pulse?.written_by !== 'ai') return reply(404, { error: 'There is no AI summary to translate.' })
      if (pulse.translations?.[language]) return reply(200, { translated: true })

      const answer = await askGemini(translateInstructions(language), translationInput(pulse), TRANSLATION_SCHEMA, config)
      const translation = readTranslation(answer, pulse, language)
      if (!translation) return reply(502, { error: 'The summary could not be translated.' })
      // Only onto the same summary: it may have been rewritten or removed meanwhile.
      const updated = await createClient(config.url, config.secretKey, options)
        .from('carepulse_summaries')
        .update({ content: { ...pulse, translations: { ...pulse.translations, [language]: translation } } })
        .eq('circle_id', circleId).eq('period', period).eq('period_start', indiaDay(start))
        .eq('generated_at', summary.data!.generated_at)
        .select('id')
      if (updated.error || !updated.data.length) return reply(409, { error: 'The summary changed. Try again.' })
      return reply(200, { translated: true })
    }

    const entries = await asCaller.from('journal_entries').select('id, author_id, category, body, created_at')
      .eq('circle_id', circleId).gte('created_at', start.toISOString())
      .order('created_at', { ascending: false }).limit(100)
    if (entries.error) return reply(500, { error: 'The records could not be read.' })

    const people = new Map(
      members.data.map((m) => [m.user_id, { role: m.role, name: (m.profile as unknown as { full_name: string }).full_name }]),
    )
    const journal: Entry[] = entries.data.reverse().map(({ author_id, ...entry }) => ({
      ...entry,
      author: people.get(author_id)?.name ?? 'Someone',
      role: people.get(author_id)?.role ?? 'former member',
    }))
    const content: CarePulse = writeUp(journal.length ? await askGemini(INSTRUCTIONS, modelInput(journal), SCHEMA, config) : null, journal)

    if (content.written_by === 'quotes') {
      // Quotes are for when there is nothing better. Keep an earlier AI summary.
      const earlier = await asCaller.from('carepulse_summaries').select('content')
        .eq('circle_id', circleId).eq('period', period).eq('period_start', indiaDay(start)).maybeSingle()
      if (earlier.data?.content.written_by === 'ai') return reply(200, { kept: true })
    }

    // People can only read summaries, so saving one needs the server's own key.
    // It is used only for summaries, and only after the membership check above.
    const saved = await createClient(config.url, config.secretKey, options)
      .from('carepulse_summaries')
      .upsert(
        { circle_id: circleId, period, period_start: indiaDay(start), content, generated_at: now.toISOString() },
        { onConflict: 'circle_id,period,period_start' },
      )
    if (saved.error) return reply(500, { error: 'The summary could not be saved.' })
    return reply(200, { content, generated_at: now.toISOString() })
  }
}
