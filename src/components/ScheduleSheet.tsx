import logo from '../assets/logo.png'
import { formatDay, formatMonth } from '../dates'
import { sheetTables } from '../exportCalendar'
import type { Assignment, Ministry, UnavailableMember } from '../types'

interface Props {
  assignments: Assignment[]
  ministries: Ministry[]
  unavailable: UnavailableMember[]
  /** The filters in use. */
  caption?: string
}

/**
 * The schedule as a table of ministries by date. A month grid wastes paper,
 * because the days without a service take up most of it.
 */
export default function ScheduleSheet({
  assignments,
  ministries,
  unavailable,
  caption,
}: Props) {
  const tables = sheetTables(assignments.map(({ date }) => date))
  const rows = ministries.filter(({ id }) =>
    assignments.some(({ ministry }) => ministry.id === id),
  )
  const hasManyServices =
    new Set(assignments.map(({ event }) => event.id)).size > 1

  const cell = (ministryId: string, date: string) => {
    const services = new Map<string, { name: string; members: string[] }>()
    for (const item of assignments) {
      if (item.ministry.id !== ministryId || item.date !== date) continue
      const service = services.get(item.event.id) ?? {
        name: item.event.eventName,
        members: [],
      }
      services.set(item.event.id, service)
      service.members.push(
        item.isMemberUnavailable
          ? `${item.member.name} (not available)`
          : item.member.name,
      )
    }
    return [...services.values()].map(({ name, members }) => (
      <div key={name}>
        {hasManyServices && <span className="italic">{name}: </span>}
        {members.join(', ')}
      </div>
    ))
  }

  const notAvailable = (date: string) =>
    unavailable
      .filter((item) => item.date === date)
      .map(({ member }) => member.name)
      .join(', ')

  return (
    <div className="text-sm text-ink print:text-xs">
      <style>{'@page { size: landscape; margin: 10mm; }'}</style>
      <div className="mb-3 flex items-center gap-3">
        <img src={logo} alt="" className="h-12" />
        <div>
          <h2 className="text-lg font-semibold">Ministry Schedule</h2>
          {caption && <p className="text-slate-600">{caption}</p>}
        </div>
      </div>
      {tables.length === 0 && <p>No assignments yet.</p>}
      {tables.map(({ month, dates }) => (
        <section key={dates[0]} className="mb-5 break-inside-avoid">
          <h3 className="mb-1 font-semibold">{formatMonth(month)}</h3>
          <table className="w-full table-fixed border-collapse">
            <thead>
              <tr>
                <th className="w-40 border border-slate-300 bg-slate-100 px-2 py-1 text-left">
                  Ministry
                </th>
                {dates.map((date) => (
                  <th
                    key={date}
                    className="border border-slate-300 bg-slate-100 px-2 py-1 text-left"
                  >
                    {formatDay(date)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ id, name }) => (
                <tr key={id} className="break-inside-avoid">
                  <th className="border border-slate-300 px-2 py-1 text-left align-top">
                    {name}
                  </th>
                  {dates.map((date) => (
                    <td
                      key={date}
                      className="border border-slate-300 px-2 py-1 align-top"
                    >
                      {cell(id, date)}
                    </td>
                  ))}
                </tr>
              ))}
              {dates.some(notAvailable) && (
                <tr className="break-inside-avoid text-slate-600">
                  <th className="border border-slate-300 px-2 py-1 text-left align-top">
                    Not available
                  </th>
                  {dates.map((date) => (
                    <td
                      key={date}
                      className="border border-slate-300 px-2 py-1 align-top"
                    >
                      {notAvailable(date)}
                    </td>
                  ))}
                </tr>
              )}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  )
}
