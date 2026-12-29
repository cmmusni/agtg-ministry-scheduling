import { ReactNode, useCallback, useEffect, useState } from 'react'
import { api, ApiError, errorMessages } from '../api'
import { isPhone } from '../media'
import type {
  Assignment,
  Ministry,
  Person,
  ScheduleForm,
  SlotMember,
} from '../types'
import SundayCard from './SundayCard'
import { ErrorBox } from './ui'

const slotKey = (event: string, date: string) => `${event}|${date}`

interface Props {
  basePath: string
  form: ScheduleForm
  leader: Person
  session?: string
  /** Google sign-in, which a secured name needs before saving. */
  signIn: ReactNode
  onSessionLost: () => void
  ministry: Ministry
  onBack: () => void
  onSaved: (saved: Assignment[]) => void
}

export default function MemberStep({
  basePath,
  form,
  leader,
  session,
  signIn,
  onSessionLost,
  ministry,
  onBack,
  onSaved,
}: Props) {
  const [eventId, setEventId] = useState(
    form.events.length === 1 ? form.events[0].id : '',
  )
  const [members, setMembers] = useState<Record<string, SlotMember[]>>({})
  const [selected, setSelected] = useState<Record<string, string[]>>({})
  const [errors, setErrors] = useState<string[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const needsSignIn = leader.isSecured && !session

  const loadSlot = useCallback(
    async (key: string) => {
      const [event, date] = key.split('|')
      const query = new URLSearchParams({ ministry: ministry.id, event, date })
      const list = await api<SlotMember[]>(`${basePath}/members?${query}`, {
        auth: false,
      })
      setMembers((current) => ({ ...current, [key]: list }))
      // Drops anyone who became unavailable since they were ticked.
      setSelected((current) => ({
        ...current,
        [key]: (current[key] ?? []).filter((id) =>
          list.some((member) => member.id === id && member.canAssign),
        ),
      }))
    },
    [basePath, ministry.id],
  )

  useEffect(() => {
    if (!eventId) return
    Promise.all(
      form.dates.map((date) => loadSlot(slotKey(eventId, date))),
    ).catch((error) => setErrors(errorMessages(error)))
  }, [eventId, form.dates, loadSlot])

  const toggle = (key: string, memberId: string) =>
    setSelected((current) => {
      const ids = current[key] ?? []
      return {
        ...current,
        [key]: ids.includes(memberId)
          ? ids.filter((id) => id !== memberId)
          : [...ids, memberId],
      }
    })

  const filledSlots = Object.entries(selected).filter(([, ids]) => ids.length)
  const total = filledSlots.reduce((sum, [, ids]) => sum + ids.length, 0)
  const countFor = (event: string) =>
    filledSlots
      .filter(([key]) => key.startsWith(`${event}|`))
      .reduce((sum, [, ids]) => sum + ids.length, 0)

  const goBack = () => {
    if (!total || window.confirm('Discard your unsaved selections?')) onBack()
  }

  const save = async () => {
    setErrors([])
    setIsSaving(true)
    try {
      const saved = await api<Assignment[]>(`${basePath}/assignments`, {
        method: 'POST',
        auth: false,
        memberSession: session,
        body: {
          leader: leader.id,
          ministry: ministry.id,
          slots: filledSlots.map(([key, ids]) => {
            const [event, date] = key.split('|')
            return { event, date, members: ids }
          }),
        },
      })
      onSaved(saved)
    } catch (error) {
      setIsSaving(false)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      if (error instanceof ApiError && error.status === 401) {
        // The sign-in panel explains what to do.
        onSessionLost()
        return
      }
      setErrors(errorMessages(error))
      // Someone may have been taken meanwhile, so refresh who is available.
      const visible = form.dates.map((date) => slotKey(eventId, date))
      const keys = new Set([...filledSlots.map(([key]) => key), ...visible])
      await Promise.all([...keys].map(loadSlot)).catch(() => undefined)
    }
  }

  return (
    <div className="space-y-4 pb-24">
      <div className="mx-auto max-w-xl space-y-4">
        <div className="card flex items-center justify-between gap-3 p-4">
          <div>
            <p className="font-semibold">{ministry.name}</p>
            <p className="text-sm text-slate-600">Assigned by {leader.name}</p>
          </div>
          <button
            type="button"
            className="btn-secondary !py-2"
            onClick={goBack}
          >
            Change
          </button>
        </div>

        {errors.length > 0 && (
          <div className="space-y-2">
            <ErrorBox messages={errors} />
            {total > 0 && (
              <p className="text-sm text-slate-600">
                Nothing was saved yet. Review your selection and save again.
              </p>
            )}
          </div>
        )}

        {leader.isSecured && <div className="card p-4">{signIn}</div>}

        {form.events.length > 1 && (
          <div className="card p-4">
            <label className="label" htmlFor="service">
              Service
            </label>
            <select
              id="service"
              className="field"
              value={eventId}
              onChange={(event) => setEventId(event.target.value)}
            >
              <option value="" disabled>
                Please select
              </option>
              {form.events.map(({ id, eventName }) => (
                <option key={id} value={id}>
                  {eventName}
                  {countFor(id) ? ` (${countFor(id)} selected)` : ''}
                </option>
              ))}
            </select>
            <p className="mt-2 text-sm text-slate-500">
              You can switch services. Your selections are kept until you save.
            </p>
          </div>
        )}
      </div>

      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
        {eventId &&
          form.dates.map((date, index) => {
            const key = slotKey(eventId, date)
            return (
              <SundayCard
                key={key}
                date={date}
                members={members[key]}
                eventId={eventId}
                selected={selected[key] ?? []}
                // One at a time on phones, where five open lists are a long scroll.
                isInitiallyOpen={index === 0 || !isPhone()}
                onToggle={(memberId) => toggle(key, memberId)}
              />
            )
          })}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
        <div className="page flex items-center justify-between gap-3">
          <span className="text-sm text-slate-600">
            {total} {total === 1 ? 'assignment' : 'assignments'} to save
          </span>
          <button
            type="button"
            className="btn-primary"
            disabled={!total || isSaving || needsSignIn}
            onClick={save}
          >
            {isSaving ? 'Saving…' : 'Save assignments'}
          </button>
        </div>
      </div>
    </div>
  )
}
