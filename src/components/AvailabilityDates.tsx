import { FormEvent, useEffect, useState } from 'react'
import { api, ApiError, errorMessages } from '../api'
import { formatDay } from '../dates'
import type { MemberDates } from '../types'
import { ErrorBox, Loading } from './ui'

interface Props {
  path: string
  sundays: string[]
  session?: string
  onSessionLost: () => void
  onLoaded: (dates: MemberDates) => void
  onSaved: (dates: MemberDates) => void
}

export default function AvailabilityDates({
  path,
  sundays,
  session,
  onSessionLost,
  onLoaded,
  onSaved,
}: Props) {
  const [blocked, setBlocked] = useState<string[] | null>(null)
  const [reasons, setReasons] = useState<Record<string, string>>({})
  // Dates with a saved reason that is hidden, so it can be left as it is.
  const [hiddenReasons, setHiddenReasons] = useState<string[]>([])
  const [errors, setErrors] = useState<string[]>([])
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    let isCurrent = true
    api<MemberDates>(path, { auth: false, memberSession: session })
      .then((result) => {
        if (!isCurrent) return
        setBlocked(result.dates.map(({ date }) => date))
        setReasons(
          Object.fromEntries(
            result.dates.map(({ date, reason }) => [date, reason ?? '']),
          ),
        )
        setHiddenReasons(
          result.dates
            .filter(({ hasReason, reason }) => hasReason && !reason)
            .map(({ date }) => date),
        )
        onLoaded(result)
      })
      .catch((error) => {
        if (!isCurrent) return
        if (error instanceof ApiError && error.status === 401) onSessionLost()
        else setErrors(errorMessages(error))
      })
    return () => {
      isCurrent = false
    }
  }, [path, session, onSessionLost, onLoaded])

  if (!blocked) {
    return errors.length ? <ErrorBox messages={errors} /> : <Loading />
  }

  const toggle = (date: string) =>
    setBlocked(
      blocked.includes(date)
        ? blocked.filter((item) => item !== date)
        : [...blocked, date],
    )

  const save = async (event: FormEvent) => {
    event.preventDefault()
    setErrors([])
    setIsSaving(true)
    try {
      const result = await api<MemberDates>(path, {
        method: 'PUT',
        auth: false,
        memberSession: session,
        body: {
          dates: blocked.map((date) => ({
            date,
            reason: reasons[date]?.trim() || undefined,
          })),
        },
      })
      onSaved(result)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) onSessionLost()
      else setErrors(errorMessages(error))
      setIsSaving(false)
    }
  }

  return (
    <form className="space-y-4" onSubmit={save}>
      <fieldset>
        <legend className="label">
          Tick the Sundays you are <strong>not</strong> available
        </legend>
        <p className="mb-2 text-sm text-slate-600">
          Please give a reason for each one. Only church admins can see it.
        </p>
        <ul className="divide-y divide-slate-100 rounded-md border border-slate-200">
          {sundays.map((date) => (
            <li key={date}>
              <label className="flex cursor-pointer items-center gap-3 px-3 py-3 hover:bg-slate-50">
                <input
                  type="checkbox"
                  className="h-5 w-5 accent-brand"
                  checked={blocked.includes(date)}
                  onChange={() => toggle(date)}
                />
                {formatDay(date)}
              </label>
              {blocked.includes(date) && (
                <div className="px-3 pb-3 pl-11">
                  <input
                    type="text"
                    className="field"
                    aria-label={`Reason for ${formatDay(date)}`}
                    placeholder={
                      hiddenReasons.includes(date)
                        ? 'Reason saved. Type to replace it.'
                        : 'Reason (required)'
                    }
                    maxLength={200}
                    required={!hiddenReasons.includes(date)}
                    pattern=".*\S.*"
                    title="Please give a reason"
                    value={reasons[date] ?? ''}
                    onChange={(event) =>
                      setReasons({ ...reasons, [date]: event.target.value })
                    }
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      </fieldset>
      <ErrorBox messages={errors} />
      <button className="btn-primary w-full" disabled={isSaving}>
        {isSaving ? 'Saving…' : 'Save'}
      </button>
    </form>
  )
}
