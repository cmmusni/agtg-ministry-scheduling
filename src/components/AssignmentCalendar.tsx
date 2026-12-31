import type { CalendarOptions } from '@fullcalendar/core'
import FullCalendar from '@fullcalendar/react'
import { useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { errorMessages } from '../api'
import { formatFullDate } from '../dates'
import { download, downloadCsv, exportFileName } from '../exportCalendar'
import type { Assignment, Ministry, UnavailableMember } from '../types'
import ScheduleSheet from './ScheduleSheet'
import { ErrorBox } from './ui'

const COLORS = [
  '#2c747b', '#9333ea', '#b45309', '#1d4ed8', '#be123c',
  '#4d7c0f', '#0369a1', '#a21caf', '#c2410c', '#4338ca',
  '#0f766e', '#92400e', '#db2777', '#15803d', '#475569',
]

interface ServiceGroup {
  id: string
  name: string
  assignments: Assignment[]
}

/** Everyone serving in one ministry on one day, split by service. */
interface DayGroup {
  key: string
  date: string
  ministry: Ministry
  services: ServiceGroup[]
}

const groupByMinistry = (assignments: Assignment[]) => {
  const groups = new Map<string, DayGroup>()
  for (const assignment of assignments) {
    const { date, ministry, event } = assignment
    const key = `${date}|${ministry.id}`
    const group = groups.get(key) ?? { key, date, ministry, services: [] }
    groups.set(key, group)

    let service = group.services.find(({ id }) => id === event.id)
    if (!service) {
      service = { id: event.id, name: event.eventName, assignments: [] }
      group.services.push(service)
    }
    service.assignments.push(assignment)
  }
  return [...groups.values()]
}

const memberNames = ({ assignments }: ServiceGroup) =>
  assignments
    .map(({ member, isMemberUnavailable }) =>
      isMemberUnavailable ? `${member.name} (not available)` : member.name,
    )
    .join(', ')

interface Props {
  assignments: Assignment[]
  ministries: Ministry[]
  options: CalendarOptions
  unavailable: UnavailableMember[]
  /** The filters in use, named on printed and saved schedules. */
  caption?: string
  /** Leave out to make the calendar read-only. */
  onRemove?: (assignment: Assignment) => Promise<void>
}

export default function AssignmentCalendar({
  assignments,
  ministries,
  options,
  unavailable,
  caption,
  onRemove,
}: Props) {
  const [selectedKey, setSelectedKey] = useState('')
  const [isRemoving, setIsRemoving] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const [saveErrors, setSaveErrors] = useState<string[]>([])
  const dialog = useRef<HTMLDialogElement>(null)
  const calendar = useRef<FullCalendar>(null)
  const sheet = useRef<HTMLDivElement>(null)

  const title = () => calendar.current!.getApi().view.title

  const saveImage = async () => {
    setSaveErrors([])
    // The sheet is only laid out while saving, so it must be there first.
    flushSync(() => setIsSaving(true))
    try {
      const { toPng } = await import('html-to-image')
      const url = await toPng(sheet.current!, {
        backgroundColor: '#ffffff',
        pixelRatio: 2,
      })
      download(exportFileName(title(), 'png'), url)
    } catch {
      setSaveErrors(["The image couldn't be saved. Try printing instead."])
    } finally {
      setIsSaving(false)
    }
  }

  const exportCsv = () =>
    downloadCsv(exportFileName(title(), 'csv'), assignments)

  const groups = useMemo(() => groupByMinistry(assignments), [assignments])
  const selected = groups.find(({ key }) => key === selectedKey)

  const events = useMemo(() => {
    const order = new Map(ministries.map(({ id }, index) => [id, index]))
    const namesByDate = new Map<string, string[]>()
    for (const { date, member } of unavailable) {
      namesByDate.set(date, [...(namesByDate.get(date) ?? []), member.name])
    }
    const blocked = [...namesByDate].map(([date, names]) => ({
      id: `unavailable|${date}`,
      title: `Not available: ${names.join(', ')}`,
      start: date,
      allDay: true,
      color: '#475569',
      // After every ministry.
      order: ministries.length,
      names,
    }))
    const assigned = groups.map((group) => {
      const position = order.get(group.ministry.id) ?? 0
      return {
        id: group.key,
        title: `${group.ministry.name}: ${group.services.map(memberNames).join(', ')}`,
        start: group.date,
        allDay: true,
        color: COLORS[position % COLORS.length],
        order: position,
        group,
      }
    })
    return [...assigned, ...blocked]
  }, [groups, ministries, unavailable])

  const open = (key: string) => {
    setErrors([])
    setSelectedKey(key)
    dialog.current?.showModal()
  }

  const remove = async (assignment: Assignment) => {
    const { member, ministry } = assignment
    if (!onRemove || !window.confirm(`Remove ${member.name} from ${ministry.name}?`))
      return
    const isLast =
      selected?.services.flatMap((service) => service.assignments).length === 1
    setErrors([])
    setIsRemoving(true)
    try {
      await onRemove(assignment)
      if (isLast) dialog.current?.close()
    } catch (error) {
      setErrors(errorMessages(error))
    } finally {
      setIsRemoving(false)
    }
  }

  return (
    <>
      <div className="flex flex-wrap justify-end gap-2 print:hidden">
        <button
          type="button"
          className="btn-secondary !py-2"
          onClick={() => window.print()}
        >
          Print
        </button>
        <button
          type="button"
          className="btn-secondary !py-2"
          disabled={isSaving}
          onClick={saveImage}
        >
          {isSaving ? 'Saving…' : 'Save image'}
        </button>
        <button
          type="button"
          className="btn-secondary !py-2"
          disabled={assignments.length === 0}
          onClick={exportCsv}
        >
          Export CSV
        </button>
      </div>
      <ErrorBox messages={saveErrors} />
      {/* Hidden on screen. Shown on paper, or off-screen while saving. */}
      <div
        className={
          isSaving ? 'fixed left-[-200rem] top-0' : 'hidden print:block'
        }
      >
        <div
          ref={sheet}
          className={isSaving ? 'w-[70rem] bg-white p-6' : undefined}
        >
          <ScheduleSheet
            assignments={assignments}
            ministries={ministries}
            unavailable={unavailable}
            caption={caption}
          />
        </div>
      </div>
      <div className="card p-2 sm:p-5 print:hidden">
        <FullCalendar
          ref={calendar}
          height="auto"
          eventOrder="order"
          eventOrderStrict
          {...options}
          events={events}
          eventContent={({ event }) => {
            const group = event.extendedProps.group as DayGroup | undefined
            if (!group) {
              return (
                <div className="overflow-hidden px-0.5">
                  <div className="font-semibold">Not available</div>
                  <div>{event.extendedProps.names.join(', ')}</div>
                </div>
              )
            }
            const { ministry, services } = group
            return (
              <div className="overflow-hidden px-0.5">
                <div className="font-semibold">{ministry.name}</div>
                {services.map((service) => (
                  <div key={service.id}>
                    {services.length > 1 && (
                      <span className="italic">{service.name}: </span>
                    )}
                    {memberNames(service)}
                  </div>
                ))}
              </div>
            )
          }}
          eventClick={({ event }) =>
            event.extendedProps.group && open(event.id)
          }
        />
      </div>

      <dialog
        ref={dialog}
        className="!m-auto w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-lg p-0 shadow-xl max-h-[85dvh] backdrop:bg-black/40"
      >
        {selected && (
          <div className="p-5">
            <h2 className="text-lg font-semibold">{selected.ministry.name}</h2>
            <p className="text-sm text-slate-600">
              {formatFullDate(selected.date)}
            </p>
            <div className="mt-3 space-y-4">
              <ErrorBox messages={errors} />
              {selected.services.map((service) => (
                <section key={service.id}>
                  <h3 className="text-sm font-medium text-slate-500">
                    {service.name}
                  </h3>
                  <ul className="divide-y divide-slate-100">
                    {service.assignments.map((assignment) => (
                      <li
                        key={assignment.id}
                        className="flex items-center justify-between gap-3 py-2"
                      >
                        <div>
                          {assignment.member.name}
                          {assignment.assignedBy && (
                            <span className="block text-xs text-slate-500">
                              Assigned by {assignment.assignedBy}
                              {assignment.isVerified &&
                                ', signed in with Google'}
                            </span>
                          )}
                          {assignment.isMemberUnavailable && (
                            <span className="block text-sm font-medium text-amber-700">
                              Not available on this date
                            </span>
                          )}
                        </div>
                        {onRemove && (
                          <button
                            type="button"
                            className="btn shrink-0 !px-3 !py-1.5 text-red-700 hover:bg-red-50"
                            aria-label={`Remove ${assignment.member.name}`}
                            disabled={isRemoving}
                            onClick={() => remove(assignment)}
                          >
                            Remove
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                className="btn-secondary"
                autoFocus
                onClick={() => dialog.current?.close()}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </dialog>
    </>
  )
}
