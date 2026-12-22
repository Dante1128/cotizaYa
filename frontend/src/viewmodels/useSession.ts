import { useSyncExternalStore } from 'react'
import { services } from '@/services'
import type { Session } from '@/services/repositories'

const KEY = 'cotizaya.session'
let session: Session | null = JSON.parse(localStorage.getItem(KEY) ?? 'null')
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export const getSession = () => session

export async function login(identity: string, password: string) {
  session = await services.auth.login(identity, password)
  localStorage.setItem(KEY, JSON.stringify(session))
  emit()
}

export async function logout() {
  await services.auth.logout()
  session = null
  localStorage.removeItem(KEY)
  emit()
}

/** Estado compartido de sesión (ViewModel singleton). */
export function useSession() {
  const s = useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => session,
  )
  return { session: s, isLoggedIn: !!s, login, logout }
}
