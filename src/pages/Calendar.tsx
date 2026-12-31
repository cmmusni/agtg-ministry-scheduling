import type { CalendarOptions } from '@fullcalendar/core'
import dayGridPlugin from '@fullcalendar/daygrid'
import listPlugin from '@fullcalendar/list'
import multiMonthPlugin from '@fullcalendar/multimonth'
import { useEffect, useMemo, useState } from 'react'
import { api, errorMessages } from '../api'
import AssignmentCalendar from '../components/AssignmentCalendar'
import AssignmentFilters from '../components/AssignmentFilters'
import { ErrorBox } from '../components/ui'
import { dayBefore, formatDay } from '../dates'
import { filterCaption } from '../exportCalendar'
import { isPhone } from '../media'
import type {
  Assignment,
  Ministry,
  ServiceEvent,
  Unavailability,
} from '../types'

export default function Calendar() {
  const [range, setRange] = useState<{ from: string; to: string } | null>(null)
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [unavailable, setUnavailable] = useState<Unavailability[]>([])
  const [ministries, setMinistries] = useState<Ministry[]>([])
  const [services, setServices] = useState<ServiceEvent[]>([])
  const [ministryId, setMinistryId] = useState('')
  const [serviceId, setServiceId] = useState('')
  const [errors, setErrors] = useState<string[]>([])

  useEffect(() => {
    Promise.all([api<Ministry[]>('ministries'), api<ServiceEvent[]>('events')])
      .then(([ministryList, serviceList]) => {
        setMinistries(ministryList)
        setServices(serviceList)
      })
      .catch((error) => setErrors(errorMessages(error)))
  }, [])

  useEffect(() => {
    if (!range) return
    let isCurrent = true
    const query = new URLSearchParams({
      ...range,
      ...(ministryId && { ministry: ministryId }),
      ...(serviceId && { event: serviceId }),
    })
    api<Assignment[]>(`ministry-assignments?${query}`)
      .then((list) => {
        if (!isCurrent) return
        setAssignments(list)
        setErrors([])
      })
      .catch((error) => isCurrent && setErrors(errorMessages(error)))
    return () => {
      isCurrent = false
    }
  }, [range, ministryId, serviceId])

  useEffect(() => {
    if (!range) return
    let isCurrent = true
    api<Unavailability[]>(`member-unavailability?${new URLSearchParams(range)}`)
      .then((list) => isCurrent && setUnavailable(list))
      .catch((error) => isCurrent && setErrors(errorMessages(error)))
    return () => {
      isCurrent = false
    }
  }, [range])

  const options = useMemo<CalendarOptions>(
    () => ({
      plugins: [dayGridPlugin, multiMonthPlugin, listPlugin],
      // A month grid is too cramped to read on a phone.
      initialView: isPhone() ? 'listMonth' : 'dayGridMonth',
      headerToolbar: {
        left: 'prev,next today',
        center: 'title',
        right: 'multiMonthYear,dayGridMonth,dayGridWeek,dayGridDay,listMonth',
      },
      buttonText: {
        today: 'Today',
        year: 'Year',
        month: 'Month',
        week: 'Week',
        day: 'Day',
        list: 'List',
      },
      noEventsText: 'No assignments yet.',
      views: {
        dayGridMonth: { dayMaxEvents: 6 },
        multiMonthYear: { dayMaxEvents: 2 },
      },
      datesSet: ({ startStr, endStr }) =>
        setRange({ from: startStr.slice(0, 10), to: dayBefore(endStr) }),
    }),
    [],
  )

  const remove = async (assignment: Assignment) => {
    await api(`ministry-assignments/${assignment.id}`, { method: 'DELETE' })
    setAssignments((list) => list.filter(({ id }) => id !== assignment.id))
  }

  const needsReplacement = assignments.filter(
    (item) => item.isMemberUnavailable,
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3 print:hidden">
        <h1 className="mr-auto text-xl font-semibold">Assignments</h1>
        <AssignmentFilters
          ministries={ministries}
          services={services}
          ministryId={ministryId}
          serviceId={serviceId}
          onMinistryChange={setMinistryId}
          onServiceChange={setServiceId}
        />
      </div>
      <ErrorBox messages={errors} />
      {needsReplacement.length > 0 && (
        <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 print:hidden">
          <p className="font-medium">Replacements needed</p>
          <ul className="mt-1 list-disc pl-5">
            {needsReplacement.map(({ id, member, ministry, date }) => (
              <li key={id}>
                {member.name} is not available on {formatDay(date)} (
                {ministry.name})
              </li>
            ))}
          </ul>
        </div>
      )}
      <AssignmentCalendar
        assignments={assignments}
        ministries={ministries}
        options={options}
        unavailable={unavailable}
        caption={filterCaption(ministries, services, ministryId, serviceId)}
        onRemove={remove}
      />
    </div>
  )
}
