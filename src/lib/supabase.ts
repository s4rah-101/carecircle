import { createClient } from '@supabase/supabase-js'

const url: string | undefined = import.meta.env.VITE_SUPABASE_URL
const key: string | undefined = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const isConfigured = Boolean(url && key)

// The placeholder keeps createClient from throwing before setup is done;
// main.tsx shows the setup notice instead of the app in that case.
export const supabase = createClient(url || 'http://localhost', key || 'not-configured')
