import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { AuthState, SignInResult } from '../types'
import { getBackend, IS_CLOUD } from './backend'

interface AuthContextValue extends AuthState {
  ready: boolean
  isCloud: boolean
  signIn: (email: string, password: string) => Promise<SignInResult>
  signOut: () => Promise<void>
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ isAdmin: false, email: null })
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const backend = getBackend()
    let alive = true
    backend
      .getSession()
      .then((s) => {
        if (alive) setState(s)
      })
      .catch(() => undefined)
      .finally(() => {
        if (alive) setReady(true)
      })
    const off = backend.onAuthChange((s) => {
      if (alive) setState(s)
    })
    return () => {
      alive = false
      off()
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    const res = await getBackend().signIn(email, password)
    if (res.ok) {
      const s = await getBackend().getSession()
      setState(s)
    }
    return res
  }, [])

  const signOut = useCallback(async () => {
    await getBackend().signOut()
    setState({ isAdmin: false, email: null })
  }, [])

  const refresh = useCallback(async () => {
    const s = await getBackend().getSession()
    setState(s)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ ...state, ready, isCloud: IS_CLOUD, signIn, signOut, refresh }),
    [state, ready, signIn, signOut, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth 必须在 AuthProvider 内使用')
  return ctx
}
