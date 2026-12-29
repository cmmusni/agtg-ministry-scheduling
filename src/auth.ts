import { createContext, useContext } from 'react'
import type { Profile } from './types'

export interface Auth {
  profile: Profile | null
  isLoading: boolean
  login: (token: string) => Promise<void>
  logout: () => void
}

export const AuthContext = createContext<Auth | null>(null)

export const useAuth = () => {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth must be used inside AuthProvider')
  return auth
}

/** Mirrors the backend's MinistryAdminGuard; the backend has the final say. */
export const canManageMinistries = (profile: Profile) =>
  profile.isOwner === true ||
  !!profile.userMenuAccess?.some(
    ({ name, isAdmin }) => name === 'Ministry Management' && isAdmin,
  )
