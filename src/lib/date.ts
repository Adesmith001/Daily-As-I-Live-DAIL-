function pad(value: number) {
  return value.toString().padStart(2, '0')
}

export function formatDateKey(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function getTodayKey() {
  return formatDateKey(new Date())
}

export function getCurrentMonthKey(reference = new Date()) {
  return `${reference.getFullYear()}-${pad(reference.getMonth() + 1)}`
}

export function getMonthKeyFromDateKey(dateKey: string) {
  return dateKey.slice(0, 7)
}

export function parseDateKey(value: string) {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function parseMonthKey(monthKey: string) {
  const [year, month] = monthKey.split('-').map(Number)
  return new Date(year, month - 1, 1)
}

export function formatMonthLabel(monthKey: string) {
  return parseMonthKey(monthKey).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  })
}

export function shiftMonthKey(monthKey: string, deltaMonths: number) {
  const date = parseMonthKey(monthKey)
  date.setMonth(date.getMonth() + deltaMonths)
  return getCurrentMonthKey(date)
}

export function getDaysInMonth(monthKey: string) {
  const [year, month] = monthKey.split('-').map(Number)
  return new Date(year, month, 0).getDate()
}

export function getMonthDateKeys(monthKey: string) {
  const totalDays = getDaysInMonth(monthKey)
  return Array.from({ length: totalDays }, (_, index) => `${monthKey}-${pad(index + 1)}`)
}

export interface MonthCalendarCell {
  dateKey: string | null
  dayNumber: number | null
}

/**
 * Returns Monday-first calendar grid cells for the given YYYY-MM monthKey.
 */
export function getMonthCalendarCells(monthKey: string): MonthCalendarCell[] {
  const firstDay = parseMonthKey(monthKey)
  const dayOfWeek = firstDay.getDay() // 0 = Sunday .. 6 = Saturday
  const leadingEmpty = dayOfWeek === 0 ? 6 : dayOfWeek - 1
  const totalDays = getDaysInMonth(monthKey)

  const cells: MonthCalendarCell[] = Array.from({ length: leadingEmpty }, () => ({
    dateKey: null,
    dayNumber: null,
  }))

  for (let day = 1; day <= totalDays; day += 1) {
    cells.push({
      dateKey: `${monthKey}-${pad(day)}`,
      dayNumber: day,
    })
  }

  const trailingEmpty = (7 - (cells.length % 7)) % 7
  for (let index = 0; index < trailingEmpty; index += 1) {
    cells.push({ dateKey: null, dayNumber: null })
  }

  return cells
}

export function formatDateLabel(value: string) {
  return parseDateKey(value).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatShortDateLabel(value: string) {
  return parseDateKey(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}

export function formatFriendlyDay(value: string) {
  const today = getTodayKey()
  if (value === today) {
    return 'Today'
  }

  const yesterday = shiftDateKey(today, -1)
  if (value === yesterday) {
    return 'Yesterday'
  }

  return formatDateLabel(value)
}

export function shiftDateKey(value: string, amount: number) {
  const next = parseDateKey(value)
  next.setDate(next.getDate() + amount)
  return formatDateKey(next)
}

export function daysBetween(start: string, end: string) {
  const startDate = parseDateKey(start)
  const endDate = parseDateKey(end)
  const diff = endDate.getTime() - startDate.getTime()
  return Math.round(diff / 86400000)
}

export function isDateWithinDays(value: string, days: number, now = getTodayKey()) {
  return daysBetween(value, now) >= 0 && daysBetween(value, now) < days
}

export function getCurrentWeekDays(reference = new Date()) {
  const current = new Date(reference)
  const day = current.getDay()
  const mondayOffset = day === 0 ? -6 : 1 - day

  current.setDate(current.getDate() + mondayOffset)

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(current)
    date.setDate(current.getDate() + index)

    return {
      key: formatDateKey(date),
      weekday: date.toLocaleDateString(undefined, { weekday: 'short' }),
      dayNumber: date.getDate(),
    }
  })
}
