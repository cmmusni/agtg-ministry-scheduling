import { FormEvent, lazy, Suspense, useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import LinkError from '../components/LinkError'
import MemberStep from '../components/MemberStep'
import PublicHeader from '../components/PublicHeader'
import SecureName from '../components/SecureName'
import { Loading, Notice } from '../components/ui'
import { formatDay, formatMonth } from '../dates'
import { useMemberSessions } from '../memberSession'
import type { Assignment, ScheduleForm } from '../types'

const ScheduleCalendar = lazy(() => import('../components/ScheduleCalendar'))

type Step = 'details' | 'members' | 'done'

export default function Schedule() {
  const { token = '' } = useParams()
  const basePath = `public/ministry-schedule/${encodeURIComponent(token)}`
  const [form, setForm] = useState<ScheduleForm | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [step, setStep] = useState<Step>('details')
  const [leaderId, setLeaderId] = useState('')
  const [ministryId, setMinistryId] = useState('')
  const [saved, setSaved] = useState<Assignment[]>([])
  // Kept in the URL so the phone's back button returns to the form.
  const [searchParams, setSearchParams] = useSearchParams()
  const isCalendar = !!form && searchParams.get('view') === 'calendar'

  useEffect(() => {
    api<ScheduleForm>(basePath, { auth: false }).then(setForm).catch(setError)
  }, [basePath])

  const goTo = (next: Step) => {
    setStep(next)
    window.scrollTo({ top: 0 })
  }

  const leader = form?.leaders.find(({ id }) => id === leaderId)
  const ministry = form?.ministries.find(({ id }) => id === ministryId)

  const { getSession, setSession } = useMemberSessions()
  const session = leader && getSession(leader.id)
  const needsSignIn = !!leader?.isSecured && !session

  const updateSession = (value: string | null) => {
    setSession(leaderId, value)
    // Either way the name is secured: by this person, or by someone else.
    setForm(
      (current) =>
        current && {
          ...current,
          leaders: current.leaders.map((item) =>
            item.id === leaderId ? { ...item, isSecured: true } : item,
          ),
        },
    )
  }

  const signIn = form && leader && (
    <SecureName
      key={leader.id}
      person={leader}
      clientId={form.googleClientId}
      isSignedIn={!!session}
      verifyPath={`${basePath}/leaders/${leader.id}/verify`}
      onVerified={updateSession}
    />
  )

  const content = () => {
    if (error) return <LinkError error={error} />
    if (!form) return <Loading />
    if (!form.dates.length) {
      return (
        <Notice title="No Sundays left">
          All Sundays in {formatMonth(form.month)} have passed.
        </Notice>
      )
    }

    if (!form.leaders.length || !form.events.length) {
      return (
        <Notice title="The form isn't ready yet">
          Your church admin still needs to add{' '}
          {form.leaders.length ? 'services' : 'cellgroup leaders'}.
        </Notice>
      )
    }

    if (step === 'members' && leader && ministry) {
      return (
        <MemberStep
          basePath={basePath}
          form={form}
          leader={leader}
          session={session}
          signIn={signIn}
          onSessionLost={() => updateSession(null)}
          ministry={ministry}
          onBack={() => goTo('details')}
          onSaved={(assignments) => {
            setSaved(assignments)
            goTo('done')
          }}
        />
      )
    }

    if (step === 'done') {
      return (
        <div className="card p-5">
          <h2 className="text-lg font-semibold">Assignments saved</h2>
          <p className="text-sm text-slate-600">
            {ministry?.name}, assigned by {leader?.name}
          </p>
          <ul className="mt-4 divide-y divide-slate-100 text-sm">
            {saved.map(({ id, date, member, event }) => (
              <li key={id} className="py-2">
                <span className="font-medium">{member.name}</span>
                <span className="block text-slate-600">
                  {formatDay(date)}, {event.eventName}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-slate-600">
            Made a mistake? Ask your church admin to change it.
          </p>
          <button
            type="button"
            className="btn-primary mt-4 w-full"
            onClick={() => {
              setMinistryId('')
              goTo('details')
            }}
          >
            Assign more members
          </button>
        </div>
      )
    }

    return (
      <form
        className="card space-y-4 p-5"
        onSubmit={(event: FormEvent) => {
          event.preventDefault()
          goTo('members')
        }}
      >
        <div>
          <label className="label" htmlFor="leader">
            Your name
          </label>
          <select
            id="leader"
            className="field"
            required
            value={leaderId}
            onChange={(event) => setLeaderId(event.target.value)}
          >
            <option value="" disabled>
              Please select
            </option>
            {form.leaders.map(({ id, name, isSecured }) => (
              <option key={id} value={id}>
                {name}
                {isSecured && ' (secured)'}
              </option>
            ))}
          </select>
        </div>
        {signIn}
        <div>
          <label className="label" htmlFor="ministry">
            Which ministry/team are you scheduling for?
          </label>
          <select
            id="ministry"
            className="field"
            required
            value={ministryId}
            onChange={(event) => setMinistryId(event.target.value)}
          >
            <option value="" disabled>
              Please select
            </option>
            {form.ministries.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <button className="btn-primary w-full" disabled={needsSignIn}>
          Continue
        </button>
      </form>
    )
  }

  return (
    <main
      className={`page py-4 sm:py-6 ${isCalendar || step === 'members' ? '' : 'max-w-xl'}`}
    >
      <PublicHeader title="Ministry Schedule" month={form?.month} />
      {isCalendar ? (
        <Suspense fallback={<Loading />}>
          <ScheduleCalendar
            basePath={basePath}
            form={form}
            backLabel="Back to form"
            onBack={() => setSearchParams({}, { replace: true })}
          />
        </Suspense>
      ) : (
        <>
          {content()}
          {form && step !== 'members' && (
            <button
              type="button"
              className="btn-secondary mt-4 w-full"
              onClick={() => setSearchParams({ view: 'calendar' })}
            >
              View calendar
            </button>
          )}
        </>
      )}
    </main>
  )
}
