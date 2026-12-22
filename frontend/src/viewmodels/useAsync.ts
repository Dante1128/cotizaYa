import { useCallback, useEffect, useState } from 'react'

/** Utilidad de ViewModel: ejecuta una acción y expone loading/error. */
export function useAsync() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const run = useCallback(async <T,>(fn: () => Promise<T>): Promise<T | undefined> => {
    setLoading(true)
    setError('')
    try {
      return await fn()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Algo salió mal. Intenta otra vez.')
      return undefined
    } finally {
      setLoading(false)
    }
  }, [])

  return { loading, error, run }
}

/** Carga de datos al montar (con cancelación). */
export function useLoad(load: () => Promise<void>, deps: unknown[]) {
  const a = useAsync()
  const { run } = a
  useEffect(() => {
    let alive = true
    run(async () => {
      if (alive) await load()
    })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return a
}
