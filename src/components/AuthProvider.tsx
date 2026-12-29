import { ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import { api, session, setSessionExpiredHandler } from '../api'
import { AuthContext } from '../auth'
import type { Profile } from '../types'

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [isLoading, setIsLoading] = useState(() => !!session.get())

  const logout = useCallback(() => {
    session.clear()
    setProfile(null)
  }, [])

  const login = useCallback(async (token: string) => {
    session.set(token)
    setProfile(await api<Profile>('auth/profile'))
  }, [])

  useEffect(() => {
    setSessionExpiredHandler(logout)
    if (!session.get()) return
    api<Profile>('auth/profile')
      .then(setProfile)
      .catch(() => setProfile(null))
      .finally(() => setIsLoading(false))
  }, [logout])

  const value = useMemo(
    () => ({ profile, isLoading, login, logout }),
    [profile, isLoading, login, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
