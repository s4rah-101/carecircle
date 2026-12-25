import { useState } from 'react'
import { friendlyError } from './errors'
import { supabase } from './supabase'
import type { CareTask } from './types'

/** Ticks a task off, or puts it back, then refreshes the list. */
export function useTaskToggle(reload: () => Promise<void>) {
  const [saving, setSaving] = useState('')
  const [error, setError] = useState('')

  async function toggle(task: Pick<CareTask, 'id' | 'status'>) {
    setSaving(task.id)
    setError('')
    const status = task.status === 'done' ? 'pending' : 'done'
    const { error } = await supabase.from('care_tasks').update({ status }).eq('id', task.id).select('id').single()
    if (error) setError(friendlyError(error))
    await reload()
    setSaving('')
  }
  return { toggle, saving, error }
}
