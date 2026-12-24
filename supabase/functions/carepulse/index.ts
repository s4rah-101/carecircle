import { createHandler } from './handler.ts'

// Supabase provides these. Only GEMINI_API_KEY is added by hand, as a secret.
const key = (name: string, legacy: string) =>
  JSON.parse(Deno.env.get(name) ?? '{}').default ?? Deno.env.get(legacy) ?? ''

Deno.serve(
  createHandler({
    url: Deno.env.get('SUPABASE_URL')!,
    publishableKey: key('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY'),
    secretKey: key('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY'),
    geminiKey: Deno.env.get('GEMINI_API_KEY'),
  }),
)
