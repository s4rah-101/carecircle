import type { User } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from './supabase'

const AuthContext = createContext<{ user: User | null }>({ user: null })

export function AuthProvider({ children }: { children: ReactNode }) {
  // undefined = still checking for a saved session
  const [user, setUser] = useState<User | null | undefined>(undefined)

  useEffect(() => {
    // Fires once straight away with the saved session, then on every change.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  if (user === undefined) {
    return <p role="status" className="p-8 text-center text-muted">Opening CareCircle…</p>
  }
  return <AuthContext value={{ user }}>{children}</AuthContext>
}

export const useAuth = () => useContext(AuthContext)
