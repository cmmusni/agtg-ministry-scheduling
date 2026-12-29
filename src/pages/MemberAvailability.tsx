import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { api, errorMessages } from '../api'
import AvailabilityDates from '../components/AvailabilityDates'
import LinkError from '../components/LinkError'
import PublicHeader from '../components/PublicHeader'
import SecureName from '../components/SecureName'
import { ErrorBox, Loading, Notice } from '../components/ui'
import { formatDay, formatMonth } from '../dates'
import { useMemberSessions } from '../memberSession'
import type { AvailabilityForm, MemberDates, Person } from '../types'

const ScheduleCalendar = lazy(() => import('../components/ScheduleCalendar'))

export default function MemberAvailability() {
  const { token = '' } = useParams()
  const basePath = `public/member-availability/${encodeURIComponent(token)}`
  const [form, setForm] = useState<AvailabilityForm | null>(null)
  const [linkError, setLinkError] = useState<unknown>(null)
  const [search, setSearch] = useState('')
  const [results, setResults] = useState<Person[] | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [person, setPerson] = useState<Person | null>(null)
  const [memberDates, setMemberDates] = useState<MemberDates | null>(null)
  const [hasSaved, setHasSaved] = useState(false)
  const { getSession, setSession } = useMemberSessions()
  // Kept in the URL so the phone's back button returns to the dates.
  const [searchParams, setSearchParams] = useSearchParams()
  const isCalendar = !!form && searchParams.get('view') === 'calendar'

  const openCalendar = (isAfterSaving: boolean) => {
    setHasSaved(isAfterSaving)
    setSearchParams({ view: 'calendar' })
    window.scrollTo({ top: 0 })
  }

  useEffect(() => {
    api<AvailabilityForm>(basePath, { auth: false })
      .then(setForm)
      .catch(setLinkError)
  }, [basePath])

  const term = search.trim()
  useEffect(() => {
    setResults(null)
    setErrors([])
    if (term.length < 2) return
    let isCurrent = true
    const timer = setTimeout(() => {
      api<Person[]>(`${basePath}/members?${new URLSearchParams({ name: term })}`, {
        auth: false,
      })
        .then((list) => isCurrent && setResults(list))
        .catch((error) => isCurrent && setErrors(errorMessages(error)))
    }, 300)
    return () => {
      isCurrent = false
      clearTimeout(timer)
    }
  }, [basePath, term])

  const personId = person?.id
  const loseSession = useCallback(() => {
    if (!personId) return
    setSession(personId, null)
    setPerson((current) => current && { ...current, isSecured: true })
  }, [personId, setSession])

  const content = () => {
    if (linkError) return <LinkError error={linkError} />
    if (!form) return <Loading />
    if (!form.dates.length) {
      return (
        <Notice title="No Sundays left">
          All Sundays in {formatMonth(form.month)} have passed.
        </Notice>
      )
    }

    if (person) {
      const session = getSession(person.id)
      return (
        <div className="card space-y-4 p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="font-semibold">{person.name}</p>
            <button
              type="button"
              className="btn-secondary !py-2"
              onClick={() => {
                setPerson(null)
                setMemberDates(null)
                setSearch('')
              }}
            >
              Change
            </button>
          </div>
          <SecureName
            person={person}
            clientId={form.googleClientId}
            isSignedIn={!!session}
            verifyPath={`${basePath}/members/${person.id}/verify`}
            onVerified={(value) => {
              setSession(person.id, value)
              setPerson({ ...person, isSecured: true })
            }}
          />
          {(!person.isSecured || session) && (
            <AvailabilityDates
              path={`${basePath}/members/${person.id}/dates`}
              sundays={form.dates}
              session={session}
              onSessionLost={loseSession}
              onLoaded={setMemberDates}
              onSaved={(dates) => {
                setMemberDates(dates)
                openCalendar(true)
              }}
            />
          )}
        </div>
      )
    }

    return (
      <div className="card p-5">
        <label className="label" htmlFor="name">
          Find your name
        </label>
        <input
          id="name"
          type="search"
          className="field"
          placeholder="Type at least 2 letters"
          autoComplete="off"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <div className="mt-3">
          <ErrorBox messages={errors} />
          {term.length >= 2 && !results && !errors.length && (
            <p className="text-sm text-slate-500">Searching…</p>
          )}
          {results?.length === 0 && (
            <p className="text-sm text-slate-600">
              No match. Try another part of your name, or ask your church admin.
            </p>
          )}
          <ul className="divide-y divide-slate-100">
            {results?.map((result) => (
              <li key={result.id}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-3 px-1 py-3 text-left hover:bg-slate-50"
                  onClick={() => setPerson(result)}
                >
                  {result.name}
                  {result.isSecured && (
                    <span className="text-xs text-slate-500">Secured</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    )
  }

  return (
    <main className={`page py-4 sm:py-6 ${isCalendar ? '' : 'max-w-xl'}`}>
      <PublicHeader
        title={isCalendar ? 'Ministry Schedule' : 'My Availability'}
        month={form?.month}
      />
      {isCalendar ? (
        <Suspense fallback={<Loading />}>
          <ScheduleCalendar
            basePath={basePath}
            form={form}
            backLabel={person ? 'Back to my dates' : 'Back'}
            onBack={() => setSearchParams({}, { replace: true })}
          >
            {hasSaved && memberDates && (
              <div
                role="status"
                className="rounded-md bg-green-50 px-4 py-3 text-sm text-green-800"
              >
                {memberDates.dates.length
                  ? `Saved. You won't be offered for ${memberDates.dates.map(({ date }) => formatDay(date)).join('; ')}.`
                  : "Saved. You're available every Sunday."}
              </div>
            )}
            {!!memberDates?.assignedDates.length && (
              <div className="rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-900">
                You're still assigned on{' '}
                {memberDates.assignedDates.map(formatDay).join('; ')}. Please
                tell your ministry leader or church admin so they can find a
                replacement.
              </div>
            )}
          </ScheduleCalendar>
        </Suspense>
      ) : (
        <>
          {content()}
          {form && (
            <button
              type="button"
              className="btn-secondary mt-4 w-full"
              onClick={() => openCalendar(false)}
            >
              View calendar
            </button>
          )}
        </>
      )}
    </main>
  )
}
