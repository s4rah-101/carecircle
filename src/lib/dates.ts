import { currentLanguage, t } from './language'

// Care happens in India, so every date and time is entered and shown in India
// time, including for relatives looking from abroad.
const ZONE = 'Asia/Kolkata'
const DAY = 24 * 60 * 60 * 1000
export const WEEK = 7 * DAY

type When = string | Date

// The same digits in every language, so times and phone clocks match.
const locale = () => `${currentLanguage()}-IN-u-nu-latn`

/** The calendar day in India, as YYYY-MM-DD. */
export function dayKey(when: When) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(when))
}

// Chrome has no Punjabi dates and writes "M12 25, Fri", so these are ours.
const PUNJABI = {
  days: ['ਐਤ', 'ਸੋਮ', 'ਮੰਗਲ', 'ਬੁੱਧ', 'ਵੀਰ', 'ਸ਼ੁੱਕਰ', 'ਸ਼ਨੀ'],
  months: ['ਜਨ', 'ਫ਼ਰ', 'ਮਾਰਚ', 'ਅਪ੍ਰੈ', 'ਮਈ', 'ਜੂਨ', 'ਜੁਲਾ', 'ਅਗ', 'ਸਤੰ', 'ਅਕਤੂ', 'ਨਵੰ', 'ਦਸੰ'],
}

/** "Today", "Tomorrow", "Yesterday", or a short date. */
export function formatDay(when: When, now = new Date()) {
  const key = dayKey(when)
  if (key === dayKey(now)) return t('today')
  if (key === dayKey(new Date(now.getTime() + DAY))) return t('tomorrow')
  if (key === dayKey(new Date(now.getTime() - DAY))) return t('yesterday')
  if (currentLanguage() === 'pa') {
    const date = new Date(`${key}T00:00:00Z`)
    const year = key.slice(0, 4) === dayKey(now).slice(0, 4) ? '' : ` ${key.slice(0, 4)}`
    return `${PUNJABI.days[date.getUTCDay()]}, ${date.getUTCDate()} ${PUNJABI.months[date.getUTCMonth()]}${year}`
  }
  return new Intl.DateTimeFormat(locale(), {
    timeZone: ZONE,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(key.slice(0, 4) !== dayKey(now).slice(0, 4) && { year: 'numeric' }),
  }).format(new Date(when))
}

/** For a calendar leaf: "Mon", "28", "Dec". */
export function dateParts(when: When) {
  const key = dayKey(when)
  const date = new Date(`${key}T00:00:00Z`)
  if (currentLanguage() === 'pa') return { weekday: PUNJABI.days[date.getUTCDay()], day: String(date.getUTCDate()), month: PUNJABI.months[date.getUTCMonth()] }
  const part = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale(), { timeZone: 'UTC', ...options }).format(date)
  return { weekday: part({ weekday: 'short' }), day: String(date.getUTCDate()), month: part({ month: 'short' }) }
}

/** The same, for use mid-sentence: "today" rather than "Today". */
export const formatDayInline = (when: When, now = new Date()) =>
  formatDay(when, now).replace(/^(Today|Tomorrow|Yesterday)$/, (word) => word.toLowerCase())

/** "today at 5:10 pm" */
export const formatWhen = (when: When) => t('dayAtTime', { day: formatDayInline(when), time: formatTime(when) })

export function formatTime(when: When) {
  return new Intl.DateTimeFormat(locale(), {
    timeZone: ZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(when))
}

export function greeting(now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, hour: '2-digit', hourCycle: 'h23' }).format(now))
  return t(hour < 4 ? 'hello' : hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening')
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
