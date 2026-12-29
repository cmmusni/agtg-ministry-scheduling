import { FormEvent, useCallback, useEffect, useState } from 'react'
import { api, errorMessages } from '../api'
import { ErrorBox, Loading } from '../components/ui'
import {
  currentMonth,
  formatDay,
  formatMonth,
  monthsFrom,
  sundaysIn,
} from '../dates'
import type { Unavailability } from '../types'

const months = monthsFrom(currentMonth(), 13)

export default function Availability() {
  const [month, setMonth] = useState(months[1])
  const [items, setItems] = useState<Unavailability[] | null>(null)
  const [members, setMembers] = useState<{ id: string; name: string }[]>([])
  const [memberId, setMemberId] = useState('')
  const [dates, setDates] = useState<string[]>([])
  const [reason, setReason] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const sundays = sundaysIn(month)

  const load = useCallback(
    () =>
      api<Unavailability[]>(
        `member-unavailability?from=${month}-01&to=${sundaysIn(month).slice(-1)[0]}`,
      ),
    [month],
  )

  useEffect(() => {
    let isCurrent = true
    setItems(null)
    setDates([])
    load()
      .then((list) => isCurrent && setItems(list))
      .catch((error) => isCurrent && setErrors(errorMessages(error)))
    return () => {
      isCurrent = false
    }
  }, [load])

  useEffect(() => {
    api<{ id: string; name: string }[]>(
      `ministry-assignments/members?date=${months[0]}-01`,
    )
      .then(setMembers)
      .catch((error) => setErrors(errorMessages(error)))
  }, [])

  const run = async (action: () => Promise<unknown>) => {
    setErrors([])
    setIsSaving(true)
    try {
      await action()
      setItems(await load())
    } catch (error) {
      setErrors(errorMessages(error))
    } finally {
      setIsSaving(false)
    }
  }

  const block = (event: FormEvent) => {
    event.preventDefault()
    run(async () => {
      await api('member-unavailability', {
        method: 'POST',
        body: { member: memberId, dates, reason },
      })
      setMemberId('')
      setReason('')
      setDates([])
    })
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Availability</h1>
          <p className="mt-1 text-sm text-slate-600">
            Members who can't serve on a Sunday. Leaders can't assign them that
            day. Only admins can see the reasons.
          </p>
        </div>
        <select
          aria-label="Month"
          className="field sm:!w-52"
          value={month}
          onChange={(event) => setMonth(event.target.value)}
        >
          {months.map((value) => (
            <option key={value} value={value}>
              {formatMonth(value)}
            </option>
          ))}
        </select>
      </div>

      <form onSubmit={block} className="card space-y-3 p-4">
        <h2 className="font-medium">Block dates for a member</h2>
        <select
          aria-label="Member"
          className="field"
          required
          value={memberId}
          onChange={(event) => setMemberId(event.target.value)}
        >
          <option value="" disabled>
            Select a member
          </option>
          {members.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {sundays.map((date) => (
            <label
              key={date}
              className="flex min-h-9 items-center gap-2 text-sm"
            >
              <input
                type="checkbox"
                className="h-4 w-4 accent-brand"
                checked={dates.includes(date)}
                onChange={() =>
                  setDates((current) =>
                    current.includes(date)
                      ? current.filter((item) => item !== date)
                      : [...current, date],
                  )
                }
              />
              {formatDay(date)}
            </label>
          ))}
        </div>
        <input
          type="text"
          aria-label="Reason"
          className="field"
          placeholder="Reason (required)"
          maxLength={200}
          required
          pattern=".*\S.*"
          title="Please give a reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
        <button
          className="btn-primary w-full sm:w-auto"
          disabled={isSaving || !memberId || !dates.length || !reason.trim()}
        >
          Block dates
        </button>
      </form>

      <ErrorBox messages={errors} />
      {!items && !errors.length && <Loading />}
      {items?.length === 0 && (
        <p className="card p-6 text-center text-sm text-slate-500">
          Nobody has blocked a date in {formatMonth(month)}.
        </p>
      )}
      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
        {sundays
          .map((date) => ({
            date,
            blocked: items?.filter((item) => item.date === date) ?? [],
          }))
          .filter(({ blocked }) => blocked.length)
          .map(({ date, blocked }) => (
            <section key={date} className="card p-4">
              <h2 className="font-medium">{formatDay(date)}</h2>
              <ul className="mt-1 divide-y divide-slate-100">
                {blocked.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-2"
                  >
                    <div className="min-w-0 break-words">
                      {item.member.name}
                      <span className="block text-sm text-slate-600">
                        {item.reason ?? 'No reason given'}
                      </span>
                      <span className="block text-xs text-slate-500">
                        Added by {item.createdBy}
                        {item.isVerified && ', signed in with Google'}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn-secondary !px-3 !py-2"
                      aria-label={`Unblock ${item.member.name} on ${formatDay(date)}`}
                      disabled={isSaving}
                      onClick={() =>
                        run(() =>
                          api(`member-unavailability/${item.id}`, {
                            method: 'DELETE',
                          }),
                        )
                      }
                    >
                      Unblock
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
      </div>
    </div>
  )
}
