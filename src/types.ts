export interface Profile {
  id: string
  username: string
  isOwner?: boolean
  userMenuAccess?: { name: string; isAdmin: boolean }[]
}

export interface Ministry {
  id: string
  name: string
  allowOtherMinistries: boolean
}

export interface ServiceEvent {
  id: string
  eventName: string
}

/** Someone who can be selected on a public form. */
export interface Person {
  id: string
  name: string
  /** Requires signing in with Google. */
  isSecured: boolean
}

export interface Assignment {
  id: string
  date: string
  event: ServiceEvent
  ministry: Ministry
  member: { id: string; name: string; nickname: string | null }
  assignedBy: string | null
  isVerified: boolean
  isMemberUnavailable: boolean
}

/** A member as listed for one Sunday and service. */
export interface SlotMember {
  id: string
  name: string
  nickname: string | null
  /** Whether they can still be given the ministry being scheduled. */
  canAssign: boolean
  isUnavailable: boolean
  assignments: { id: string; event: ServiceEvent; ministry: Ministry }[]
}

export type LinkType = 'assignment' | 'availability'

export interface ScheduleLink {
  id: string
  type: LinkType
  token: string
  month: string
  isActive: boolean
}

/** What both public calendars need. */
export interface PublicCalendar {
  month: string
  ministries: Ministry[]
  events: ServiceEvent[]
}

export interface ScheduleForm extends PublicCalendar {
  dates: string[]
  googleClientId: string | null
  leaders: Person[]
}

export interface AvailabilityForm extends PublicCalendar {
  dates: string[]
  googleClientId: string | null
}

export interface BlockedDate {
  date: string
  hasReason: boolean
  /** Null when hidden, which it is unless signed in with Google. */
  reason: string | null
}

export interface MemberDates {
  dates: BlockedDate[]
  assignedDates: string[]
}

/** A date someone blocked, as shown on calendars. */
export interface UnavailableMember {
  date: string
  member: { id: string; name: string }
}

export interface Unavailability extends UnavailableMember {
  id: string
  createdBy: string
  isVerified: boolean
  reason: string | null
}

export interface SecuredName {
  id: string
  memberName: string
  email: string
}
