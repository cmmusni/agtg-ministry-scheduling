import type { CalendarOptions } from '@fullcalendar/core'
import dayGridPlugin from '@fullcalendar/daygrid'
import listPlugin from '@fullcalendar/list'
import { ReactNode, useEffect, useMemo, useState } from 'react'
import { api, errorMessages } from '../api'
import { filterCaption } from '../exportCalendar'
import { isPhone } from '../media'
import type { Assignment, PublicCalendar, UnavailableMember } from '../types'
import AssignmentCalendar from './AssignmentCalendar'
import AssignmentFilters from './AssignmentFilters'
import { ErrorBox, Loading } from './ui'

interface Props {
  basePath: string
  form: PublicCalendar
  backLabel: string
  onBack: () => void
  /** Shown above the calendar. */
  children?: ReactNode
}

/** Read-only calendar, limited to the month of a public link. */
export default function ScheduleCalendar({
  basePath,
  form,
  backLabel,
  onBack,
  children,
}: Props) {
  const [assignments, setAssignments] = useState<Assignment[] | null>(null)
  const [unavailable, setUnavailable] = useState<UnavailableMember[]>([])
  const [ministryId, setMinistryId] = useState('')
  const [serviceId, setServiceId] = useState('')
  const [errors, setErrors] = useState<string[]>([])

  useEffect(() => {
    Promise.all([
      api<Assignment[]>(`${basePath}/assignments`, { auth: false }),
      api<UnavailableMember[]>(`${basePath}/unavailable`, { auth: false }),
    ])
      .then(([assignmentList, unavailableList]) => {
        setAssignments(assignmentList)
        setUnavailable(unavailableList)
      })
      .catch((error) => setErrors(errorMessages(error)))
  }, [basePath])

  const options = useMemo<CalendarOptions>(
    () => ({
      plugins: [dayGridPlugin, listPlugin],
      // A month grid is too cramped to read on a phone.
      initialView: isPhone() ? 'listMonth' : 'dayGridMonth',
      initialDate: `${form.month}-01`,
      headerToolbar: { left: 'listMonth,dayGridMonth', center: '', right: '' },
      buttonText: { month: 'Month', list: 'List' },
      showNonCurrentDates: false,
      fixedWeekCount: false,
      dayMaxEvents: 6,
      noEventsText: 'No assignments yet.',
    }),
    [form.month],
  )

  const visible = useMemo(
    () =>
      (assignments ?? []).filter(
        ({ ministry, event }) =>
          (!ministryId || ministry.id === ministryId) &&
          (!serviceId || event.id === serviceId),
      ),
    [assignments, ministryId, serviceId],
  )

  return (
    <div className="space-y-4">
      <div className="print:hidden">{children}</div>
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <button
          type="button"
          className="btn-secondary mr-auto"
          onClick={onBack}
        >
          {backLabel}
        </button>
        <AssignmentFilters
          ministries={form.ministries}
          services={form.events}
          ministryId={ministryId}
          serviceId={serviceId}
          onMinistryChange={setMinistryId}
          onServiceChange={setServiceId}
        />
      </div>
      <ErrorBox messages={errors} />
      {assignments ? (
        <AssignmentCalendar
          assignments={visible}
          ministries={form.ministries}
          options={options}
          unavailable={unavailable}
          caption={filterCaption(
            form.ministries,
            form.events,
            ministryId,
            serviceId,
          )}
        />
      ) : (
        !errors.length && <Loading />
      )}
    </div>
  )
}
