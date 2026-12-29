import { FormEvent, useEffect, useState } from 'react'
import { api, errorMessages } from '../api'
import { ErrorBox, Loading } from '../components/ui'
import { currentMonth, formatMonth, monthsFrom } from '../dates'
import type { LinkType, ScheduleLink } from '../types'

const LINK_TYPES: Record<LinkType, { label: string; path: string }> = {
  availability: { label: 'Members: block dates', path: 'availability' },
  assignment: { label: 'Leaders: assign members', path: 'schedule' },
}

const months = monthsFrom(currentMonth(), 13)
const urlFor = (link: ScheduleLink) =>
  `${window.location.origin}/${LINK_TYPES[link.type].path}/${link.token}`
const hasEnded = (link: ScheduleLink) => link.month < currentMonth()
const isUsable = (link: ScheduleLink) => link.isActive && !hasEnded(link)

export default function Links() {
  const [links, setLinks] = useState<ScheduleLink[] | null>(null)
  const [month, setMonth] = useState(months[1])
  const [type, setType] = useState<LinkType>('assignment')
  const [errors, setErrors] = useState<string[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const [copiedId, setCopiedId] = useState('')

  useEffect(() => {
    api<ScheduleLink[]>('ministry-schedule-links')
      .then(setLinks)
      .catch((error) => setErrors(errorMessages(error)))
  }, [])

  const hasLink = links?.some(
    (link) => link.month === month && link.type === type && isUsable(link),
  )

  const run = async (action: () => Promise<void>) => {
    setErrors([])
    setIsSaving(true)
    try {
      await action()
    } catch (error) {
      setErrors(errorMessages(error))
    } finally {
      setIsSaving(false)
    }
  }

  const create = (event: FormEvent) => {
    event.preventDefault()
    run(async () => {
      const link = await api<ScheduleLink>('ministry-schedule-links', {
        method: 'POST',
        body: { month, type },
      })
      setLinks((current) => [link, ...(current ?? [])])
    })
  }

  const setActive = (link: ScheduleLink, isActive: boolean) =>
    run(async () => {
      const updated = await api<ScheduleLink>(
        `ministry-schedule-links/${link.id}`,
        { method: 'PATCH', body: { isActive } },
      )
      setLinks(
        (current) =>
          current?.map((item) => (item.id === link.id ? updated : item)) ??
          null,
      )
    })

  const copy = async (link: ScheduleLink) => {
    try {
      await navigator.clipboard.writeText(urlFor(link))
      setCopiedId(link.id)
    } catch {
      setErrors(['Could not copy. Select the link and copy it manually.'])
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold">Monthly links</h1>
        <p className="mt-1 text-sm text-slate-600">
          Each month, first send members the link to block their dates, then
          send your cellgroup leaders the link to assign members. Anyone with
          the leaders' link can assign members, so share it only with them.
        </p>
      </div>

      <form
        onSubmit={create}
        className="card flex flex-wrap items-end gap-3 p-4"
      >
        <div className="min-w-48 flex-1">
          <label className="label" htmlFor="month">
            Month
          </label>
          <select
            id="month"
            className="field"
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
        <div className="min-w-48 flex-1">
          <label className="label" htmlFor="type">
            Link for
          </label>
          <select
            id="type"
            className="field"
            value={type}
            onChange={(event) => setType(event.target.value as LinkType)}
          >
            {Object.entries(LINK_TYPES).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <button
          className="btn-primary w-full sm:w-auto"
          disabled={isSaving || !links || hasLink}
        >
          Create link
        </button>
        {hasLink && (
          <p className="w-full text-sm text-slate-600">
            {formatMonth(month)} already has an active link of this kind. Copy
            it below, or turn it off to create a new one.
          </p>
        )}
      </form>

      <ErrorBox messages={errors} />
      {!links && !errors.length && <Loading />}
      {links?.length === 0 && (
        <p className="card p-6 text-center text-sm text-slate-500">
          No links yet.
        </p>
      )}

      <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {links?.map((link) => (
          <li key={link.id} className="card p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-medium">{formatMonth(link.month)}</h2>
                <p className="text-sm text-slate-600">
                  {LINK_TYPES[link.type].label}
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  isUsable(link)
                    ? 'bg-green-100 text-green-800'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {hasEnded(link) ? 'Ended' : link.isActive ? 'Active' : 'Off'}
              </span>
            </div>
            {isUsable(link) && (
              <input
                readOnly
                aria-label={`${LINK_TYPES[link.type].label}, ${formatMonth(link.month)}`}
                className="field mt-3 !text-sm text-slate-600"
                value={urlFor(link)}
                onFocus={(event) => event.target.select()}
              />
            )}
            {!hasEnded(link) && (
              <div className="mt-3 flex flex-wrap gap-2">
                {link.isActive && (
                  <>
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => copy(link)}
                    >
                      {copiedId === link.id ? 'Copied' : 'Copy link'}
                    </button>
                    <a
                      className="btn-secondary"
                      href={urlFor(link)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open
                    </a>
                  </>
                )}
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={isSaving}
                  onClick={() => setActive(link, !link.isActive)}
                >
                  {link.isActive ? 'Turn off' : 'Turn on'}
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
