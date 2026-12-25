import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Button, ErrorNote } from './ui'
import { useT } from '../lib/language'

/** Coordinator only; the database refuses the code to anyone else. */
export function InviteCard({ circleId }: { circleId: string }) {
  const t = useT()
  const [code, setCode] = useState('')
  const [failed, setFailed] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let current = true
    supabase
      .from('circle_invites')
      .select('code')
      .eq('circle_id', circleId)
      .single()
      .then(({ data, error }) => {
        if (!current) return
        if (error) setFailed(true)
        else setCode(`${data.code.slice(0, 4)}-${data.code.slice(4)}`)
      })
    return () => {
      current = false
    }
  }, [circleId])

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
    } catch {
      // Clipboard blocked: the code is on screen and can be selected.
    }
  }

  return (
    <section className="card rounded-3xl p-6">
      <h2 className="font-display text-2xl font-bold">{t('invite')}</h2>
      <p className="mt-1">{t('inviteText')}</p>
      {failed ? (
        <div className="mt-4"><ErrorNote>{t('loadFailed')}</ErrorNote></div>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <span className="min-h-9 rounded-2xl bg-field px-4 py-2 text-3xl font-bold tracking-widest text-accent select-all">{code || '…'}</span>
          <Button look="quiet" disabled={!code} onClick={copy}>
            <span aria-live="polite">{t(copied ? 'copied' : 'copyCode')}</span>
          </Button>
        </div>
      )}
    </section>
  )
}
