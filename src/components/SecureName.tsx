import { useState } from 'react'
import { api, errorMessages } from '../api'
import GoogleButton from './GoogleButton'
import { ErrorBox } from './ui'

interface Props {
  person: { id: string; name: string; isSecured: boolean }
  clientId: string | null
  isSignedIn: boolean
  /** Endpoint that checks the Google account against this person. */
  verifyPath: string
  onVerified: (session: string) => void
}

/** Optional Google sign-in; required once the name has been secured. */
export default function SecureName({
  person,
  clientId,
  isSignedIn,
  verifyPath,
  onVerified,
}: Props) {
  const [errors, setErrors] = useState<string[]>([])
  const [isChecking, setIsChecking] = useState(false)

  if (person.isSecured && isSignedIn) {
    return (
      <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">
        Signed in with Google. Only you can use this name.
      </p>
    )
  }
  if (!clientId) {
    return person.isSecured ? (
      <p className="text-sm text-red-700">
        This name is secured, but Google sign-in isn't available right now. Ask
        your church admin for help.
      </p>
    ) : null
  }

  const verify = async (credential: string) => {
    setErrors([])
    setIsChecking(true)
    try {
      const { session } = await api<{ session: string }>(verifyPath, {
        method: 'POST',
        auth: false,
        body: { credential },
      })
      onVerified(session)
    } catch (error) {
      setErrors(errorMessages(error))
    } finally {
      setIsChecking(false)
    }
  }

  const signIn = (
    <div className="mt-3 space-y-3">
      <ErrorBox messages={errors} />
      <GoogleButton clientId={clientId} onCredential={verify} />
      {isChecking && <p className="text-sm text-slate-500">Checking…</p>}
      <p className="text-xs text-slate-500">
        Opened this from Messenger or Facebook? If Google doesn't let you sign
        in, open this page in Chrome or Safari instead.
      </p>
    </div>
  )

  return person.isSecured ? (
    <div className="rounded-md border border-amber-200 bg-amber-50 p-3">
      <p className="text-sm font-medium">This name is secured</p>
      <p className="text-sm text-slate-600">
        Sign in with {person.name}'s Google account to continue.
      </p>
      {signIn}
    </div>
  ) : (
    <details className="rounded-md border border-slate-200 p-3">
      <summary className="cursor-pointer text-sm font-medium text-brand">
        Secure my name with Google (optional)
      </summary>
      <p className="mt-2 text-sm text-slate-600">
        After this, only you can use the name {person.name} here. Use the Google
        account with the same email your church has on file.
      </p>
      {signIn}
    </details>
  )
}
