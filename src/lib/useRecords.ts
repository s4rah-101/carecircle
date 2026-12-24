import { useCallback, useEffect, useRef, useState } from 'react'

/** Calls back whenever the person returns to the app, to pick up others' changes. */
export function useOnReturn(callback: () => void) {
  useEffect(() => {
    const onChange = () => {
      if (document.visibilityState === 'visible') callback()
    }
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [callback])
}

/** Loads records and keeps them fresh. Wrap `load` in useCallback. */
export function useRecords<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null)
  const [failed, setFailed] = useState(false)
  const latest = useRef(0)

  const reload = useCallback(async () => {
    const request = ++latest.current
    try {
      const next = await load()
      // A slower, older answer must not replace a newer one.
      if (request !== latest.current) return
      setData(next)
      setFailed(false)
    } catch {
      if (request === latest.current) setFailed(true)
    }
  }, [load])

  useEffect(() => {
    void reload()
  }, [reload])
  useOnReturn(reload)

  return { data, failed, reload }
}
