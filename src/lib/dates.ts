// Care happens in India, so every date and time is entered and shown in India
// time, including for relatives looking from abroad.
const ZONE = 'Asia/Kolkata'
const DAY = 24 * 60 * 60 * 1000
export const WEEK = 7 * DAY

type When = string | Date

/** The calendar day in India, as YYYY-MM-DD. */
export function dayKey(when: When) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(when))
}

/** "Today", "Tomorrow", "Yesterday", or a short date. */
export function formatDay(when: When, now = new Date()) {
  const key = dayKey(when)
  if (key === dayKey(now)) return 'Today'
  if (key === dayKey(new Date(now.getTime() + DAY))) return 'Tomorrow'
  if (key === dayKey(new Date(now.getTime() - DAY))) return 'Yesterday'
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: ZONE,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(key.slice(0, 4) !== dayKey(now).slice(0, 4) && { year: 'numeric' }),
  }).format(new Date(when))
}

/** The same, for use mid-sentence: "today" rather than "Today". */
export const formatDayInline = (when: When, now = new Date()) =>
  formatDay(when, now).replace(/^(Today|Tomorrow|Yesterday)$/, (word) => word.toLowerCase())

export function formatTime(when: When) {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: ZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(when))
}

export function greeting(now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, hour: '2-digit', hourCycle: 'h23' }).format(now))
  return hour < 4 ? 'Hello' : hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
}

export const startOfToday = (now = new Date()) => new Date(`${dayKey(now)}T00:00:00+05:30`).toISOString()

/** Matches the period_start that the CarePulse function saves under. */
export const periodStartDay = (period: 'daily' | 'weekly', now = new Date()) =>
  dayKey(new Date(now.getTime() - (period === 'daily' ? 0 : 6 * DAY)))

export const startOfPeriod = (period: 'daily' | 'weekly', now = new Date()) =>
  new Date(`${periodStartDay(period, now)}T00:00:00+05:30`).toISOString()

/** A task due on a day is due by the end of it. */
export const endOfDay = (date: string) => new Date(`${date}T23:59:59+05:30`).toISOString()

/** To and from the value of <input type="datetime-local">. */
export const fromInput = (value: string) => new Date(`${value}:00+05:30`).toISOString()
export const toInput = (when: When) =>
  `${dayKey(when)}T${new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, hour: '2-digit', minute: '2-digit' }).format(new Date(when))}`

/** Consecutive items that fall on the same day, keeping their order. */
export function groupByDay<T>(items: T[], when: (item: T) => string) {
  const groups: { day: string; items: T[] }[] = []
  for (const item of items) {
    const day = dayKey(when(item))
    const last = groups.at(-1)
    if (last?.day === day) last.items.push(item)
    else groups.push({ day, items: [item] })
  }
  return groups
}
