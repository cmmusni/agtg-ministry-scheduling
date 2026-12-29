import { useCallback, useState } from 'react'

const keyFor = (personId: string) => `agtg-member-session:${personId}`

/**
 * Remembers who signed in with Google until the browser tab closes. Separate
 * from the admin login, which the backend never mixes with these.
 */
export const useMemberSessions = () => {
  const [, refresh] = useState(0)

  const getSession = (personId: string) =>
    sessionStorage.getItem(keyFor(personId)) ?? undefined

  const setSession = useCallback((personId: string, session: string | null) => {
    if (session) sessionStorage.setItem(keyFor(personId), session)
    else sessionStorage.removeItem(keyFor(personId))
    refresh((count) => count + 1)
  }, [])

  return { getSession, setSession }
}
