import type { Assignment, Ministry, ServiceEvent } from './types'

/** Names the filters in use, so a printed calendar says what it leaves out. */
export const filterCaption = (
  ministries: Ministry[],
  services: ServiceEvent[],
  ministryId: string,
  serviceId: string,
) =>
  [
    ministries.find(({ id }) => id === ministryId)?.name,
    services.find(({ id }) => id === serviceId)?.eventName,
  ]
    .filter(Boolean)
    .join(' · ')

// More dates than this make the names too narrow to read.
const MAX_COLUMNS = 7

/** Dates grouped by month, then split so each table fits the page. */
export const sheetTables = (dates: string[]) => {
  const tables: { month: string; dates: string[] }[] = []
  for (const date of [...new Set(dates)].sort()) {
    const month = date.slice(0, 7)
    const last = tables[tables.length - 1]
    if (last?.month === month && last.dates.length < MAX_COLUMNS) {
      last.dates.push(date)
    } else {
      tables.push({ month, dates: [date] })
    }
  }
  return tables
}

export const exportFileName = (title: string, extension: string) => {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return `ministry-schedule-${slug}.${extension}`
}

export const download = (fileName: string, url: string) => {
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
}

// A leading quote stops spreadsheets from running a name as a formula.
const cell = (value: string) =>
  `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`

export const toCsv = (assignments: Assignment[]) =>
  [
    ['Date', 'Service', 'Ministry', 'Member', 'Note'],
    ...assignments.map(({ date, event, ministry, member, isMemberUnavailable }) => [
      date,
      event.eventName,
      ministry.name,
      member.name,
      isMemberUnavailable ? 'Not available' : '',
    ]),
  ]
    .map((row) => row.map(cell).join(','))
    .join('\r\n')

export const downloadCsv = (fileName: string, assignments: Assignment[]) => {
  // The byte order mark makes Excel read accented names correctly.
  const blob = new Blob(['\ufeff', toCsv(assignments)], {
    type: 'text/csv;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  download(fileName, url)
  URL.revokeObjectURL(url)
}
