import { useId, useState } from 'react'
import { formatDay } from '../dates'
import type { SlotMember } from '../types'

interface Props {
  date: string
  /** The service being scheduled. */
  eventId: string
  /** Undefined while loading. */
  members?: SlotMember[]
  selected: string[]
  isInitiallyOpen: boolean
  onToggle: (memberId: string) => void
}

// Those who can be picked come first, and those who blocked the date last.
const rank = ({ canAssign, isUnavailable }: SlotMember) =>
  canAssign ? 0 : isUnavailable ? 2 : 1

export default function SundayCard({
  date,
  eventId,
  members,
  selected,
  isInitiallyOpen,
  onToggle,
}: Props) {
  const [isOpen, setIsOpen] = useState(isInitiallyOpen)
  const [search, setSearch] = useState('')
  const id = useId()
  const term = search.trim().toLowerCase()
  const matches = members
    ?.filter(({ name, nickname }) =>
      `${name} ${nickname ?? ''}`.toLowerCase().includes(term),
    )
    .sort((a, b) => rank(a) - rank(b))

  return (
    <section className="card" aria-labelledby={`${id}-title`}>
      <h2>
        <button
          type="button"
          className="flex w-full items-center gap-2 rounded-lg p-4 text-left"
          aria-expanded={isOpen}
          aria-controls={`${id}-content`}
          onClick={() => setIsOpen(!isOpen)}
        >
          <span id={`${id}-title`} className="font-semibold">
            {formatDay(date)}
          </span>
          <span
            className={`ml-auto shrink-0 text-sm ${
              selected.length ? 'font-medium text-brand' : 'text-slate-500'
            }`}
          >
            {selected.length} selected
          </span>
          <svg
            aria-hidden
            viewBox="0 0 20 20"
            className={`h-5 w-5 shrink-0 fill-none stroke-slate-400 stroke-2 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          >
            <path d="m5 8 5 5 5-5" />
          </svg>
        </button>
      </h2>

      <div id={`${id}-content`} hidden={!isOpen} className="px-4 pb-4">
        {selected.length > 0 && (
          <ul className="mb-3 flex flex-wrap gap-2">
            {members
              ?.filter((member) => selected.includes(member.id))
              .map((member) => (
                <li key={member.id}>
                  <button
                    type="button"
                    className="min-h-9 rounded-full bg-brand-light px-3 py-1 text-sm text-brand-dark hover:bg-slate-200"
                    aria-label={`Remove ${member.name}`}
                    onClick={() => onToggle(member.id)}
                  >
                    {member.name} <span aria-hidden>×</span>
                  </button>
                </li>
              ))}
          </ul>
        )}

        <input
          type="search"
          className="field"
          placeholder="Search members"
          aria-label={`Search members for ${formatDay(date)}`}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        {!matches ? (
          <p className="py-4 text-center text-sm text-slate-500">
            Loading members…
          </p>
        ) : matches.length === 0 ? (
          <p className="py-4 text-center text-sm text-slate-500">
            {term ? 'No member matches.' : 'No members yet.'}
          </p>
        ) : (
          <ul className="mt-2 max-h-72 divide-y divide-slate-100 overflow-y-auto sm:max-h-96">
            {matches.map((member) => (
              <li key={member.id}>
                <label
                  className={`flex min-h-11 items-center gap-3 px-1 py-2 ${
                    member.canAssign
                      ? 'cursor-pointer hover:bg-slate-50'
                      : 'cursor-not-allowed'
                  }`}
                >
                  <input
                    type="checkbox"
                    className="h-5 w-5 shrink-0 accent-brand"
                    disabled={!member.canAssign}
                    checked={selected.includes(member.id)}
                    onChange={() => onToggle(member.id)}
                  />
                  <span className="min-w-0 break-words">
                    <span className={member.canAssign ? '' : 'text-slate-500'}>
                      {member.name}
                    </span>
                    {(member.assignments.length > 0 ||
                      member.isUnavailable) && (
                      <span className="mt-1 flex flex-wrap gap-1">
                        {member.assignments.map(({ id, ministry, event }) => (
                          <span
                            key={id}
                            className="rounded bg-brand-light px-2 py-0.5 text-xs font-medium text-brand-dark"
                          >
                            {ministry.name}
                            {event.id !== eventId && ` (${event.eventName})`}
                          </span>
                        ))}
                        {member.isUnavailable && (
                          <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
                            Not available
                          </span>
                        )}
                      </span>
                    )}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
