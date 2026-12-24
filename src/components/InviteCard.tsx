import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Button, ErrorNote } from './ui'

/** Coordinator only; the database refuses the code to anyone else. */
export function InviteCard({ circleId }: { circleId: string }) {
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
    <section className="rounded-2xl bg-panel-strong p-5">
      <h2 className="text-xl font-bold">Invite family and caregivers</h2>
      <p className="mt-1">They create an account, choose “Join a circle” and enter this code. Share it only with people you trust.</p>
      {failed ? (
        <div className="mt-4"><ErrorNote>We couldn’t load the code. Refresh the page to try again.</ErrorNote></div>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <span className="min-h-9 text-3xl font-bold tracking-widest select-all">{code || '…'}</span>
          <Button look="quiet" disabled={!code} onClick={copy}>
            <span aria-live="polite">{copied ? 'Copied' : 'Copy code'}</span>
          </Button>
        </div>
      )}
    </section>
  )
}
