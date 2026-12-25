export type Sky = 'dawn' | 'day' | 'dusk' | 'night'

/** The time of day in India, wherever the person looking is. It colours the light behind the page. */
export function skyAt(now: Date): Sky {
  const hour = (now.getTime() / 3_600_000 + 5.5) % 24
  return hour < 5 ? 'night' : hour < 8 ? 'dawn' : hour < 17 ? 'day' : hour < 19.5 ? 'dusk' : 'night'
}
