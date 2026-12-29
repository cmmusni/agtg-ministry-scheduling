import { useEffect, useState } from 'react'
import { api, errorMessages } from '../api'
import { ErrorBox, Loading } from '../components/ui'
import type { SecuredName } from '../types'

export default function SecuredNames() {
  const [names, setNames] = useState<SecuredName[] | null>(null)
  const [errors, setErrors] = useState<string[]>([])

  useEffect(() => {
    api<SecuredName[]>('member-identities')
      .then(setNames)
      .catch((error) => setErrors(errorMessages(error)))
  }, [])

  const reset = async ({ id, memberName }: SecuredName) => {
    if (
      !window.confirm(
        `Reset ${memberName}? Anyone with a link can use this name until it is secured again.`,
      )
    )
      return
    setErrors([])
    try {
      await api(`member-identities/${id}`, { method: 'DELETE' })
      setNames((list) => list?.filter((item) => item.id !== id) ?? null)
    } catch (error) {
      setErrors(errorMessages(error))
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold">Secured names</h1>
        <p className="mt-1 text-sm text-slate-600">
          These people signed in with Google, so nobody else can use their name
          on the public links. Reset one if they changed Google accounts.
        </p>
      </div>
      <ErrorBox messages={errors} />
      {!names && !errors.length && <Loading />}
      {names?.length === 0 && (
        <p className="card p-6 text-center text-sm text-slate-500">
          Nobody has secured their name yet.
        </p>
      )}
      {!!names?.length && (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {names.map((item) => (
            <li
              key={item.id}
              className="card flex items-center justify-between gap-3 p-4"
            >
              <div className="min-w-0">
                {item.memberName}
                <span className="block truncate text-xs text-slate-500">
                  {item.email}
                </span>
              </div>
              <button
                type="button"
                className="btn-secondary !px-3 !py-2"
                aria-label={`Reset ${item.memberName}`}
                onClick={() => reset(item)}
              >
                Reset
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
