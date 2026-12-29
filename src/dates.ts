// Dates travel as YYYY-MM-DD and months as YYYY-MM. They are always read and
// formatted in UTC so the viewer's timezone can never shift the day.
const toDate = (value: string) => new Date(`${value.slice(0, 10)}T00:00:00Z`)

const format = (value: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(
    toDate(value),
  )

export const formatDay = (date: string) =>
  format(date, { weekday: 'long', month: 'long', day: 'numeric' })

export const formatFullDate = (date: string) =>
  format(date, { dateStyle: 'full' })

export const formatMonth = (month: string) =>
  format(`${month}-01`, { month: 'long', year: 'numeric' })

export const dayBefore = (date: string) => {
  const day = toDate(date)
  day.setUTCDate(day.getUTCDate() - 1)
  return day.toISOString().slice(0, 10)
}

/** The current month in the Philippines, where links expire. */
export const currentMonth = () =>
  new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 7)

export const monthsFrom = (month: string, count: number) => {
  const [year, number] = month.split('-').map(Number)
  return Array.from({ length: count }, (_, index) =>
    new Date(Date.UTC(year, number - 1 + index)).toISOString().slice(0, 7),
  )
}

export const sundaysIn = (month: string) => {
  const day = toDate(`${month}-01`)
  const sundays: string[] = []
  while (day.toISOString().startsWith(month)) {
    if (day.getUTCDay() === 0) sundays.push(day.toISOString().slice(0, 10))
    day.setUTCDate(day.getUTCDate() + 1)
  }
  return sundays
}
