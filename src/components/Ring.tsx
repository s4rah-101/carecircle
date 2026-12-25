import { ICONS } from './icons'

/** A small badge riding on an arc: a person's initial, or a sign. Solid once done, an outline until then. */
export type Mark = { letter?: string; icon?: keyof typeof ICONS; colour: string | null; solid?: boolean }
export type Arc = { key: string; colour: string | null; loose?: boolean; active?: boolean; filling?: string; mark?: Mark }

const point = (turn: number) => [200 + 176 * Math.sin((turn * Math.PI) / 180), 200 - 176 * Math.cos((turn * Math.PI) / 180)]

/**
 * CareCircle's one drawing: a circle made of everyone's parts. Gaps close as things get done,
 * and when it is whole the pieces join up. Decorative; the words and controls sit on top.
 */
export function Ring({ arcs, whole = false, burst = false, className = '' }: { arcs: Arc[]; whole?: boolean; burst?: boolean; className?: string }) {
  const step = 360 / Math.max(1, arcs.length)
  const gap = whole ? 0 : arcs.length > 1 ? Math.min(12, step / 2.5) : 0
  const arc = (length: number, turn: number) => ({ strokeDasharray: `${length} ${360 - length}`, transform: `rotate(${turn - 90}deg)` })
  return (
    <svg viewBox="0 0 400 400" className={`ring-drawing overflow-visible ${className}`} fill="none" strokeWidth="24" strokeLinecap={whole ? 'butt' : 'round'} aria-hidden="true">
      <circle cx="200" cy="200" r="150" className="ring-heart fill-panel" />
      {arcs.length === 0 && <circle cx="200" cy="200" r="176" className="ring-arc stroke-gap" />}
      {arcs.map(({ key, colour, loose, active, filling }, i) => (
        <g key={key}>
          <circle
            cx="200" cy="200" r="176" pathLength={360}
            className={`ring-arc ${colour ? '' : loose ? 'stroke-loose' : 'stroke-gap'}`}
            style={{ ...arc(step - gap, i * step + gap / 2), ...(colour && { stroke: colour }), strokeWidth: active ? 34 : loose ? 10 : undefined }}
          />
          {!colour && (
            <circle
              cx="200" cy="200" r="176" pathLength={360} className="ring-arc ring-fill"
              style={{ ...arc(filling ? step - gap : 0.01, i * step + gap / 2), stroke: filling, strokeWidth: active ? 34 : undefined, opacity: filling ? 1 : 0 }}
            />
          )}
        </g>
      ))}
      {arcs.map(({ key, mark, active }, i) => {
        if (!mark) return null
        const [x, y] = point((i + 0.5) * step)
        const paint = mark.colour ?? 'var(--color-loose)'
        return (
          <g key={key} className="ring-mark" style={{ transform: `translate(${x}px, ${y}px) scale(${active ? 1.25 : 1})` }}>
            <circle r="19" strokeWidth="4" style={{ fill: mark.solid ? paint : 'var(--color-page)', stroke: mark.solid ? 'var(--color-page)' : paint }} />
            {mark.letter
              ? <text textAnchor="middle" dy="0.35em" fontSize="19" fontWeight="700" style={{ fill: mark.solid ? 'var(--color-page)' : paint }}>{mark.letter}</text>
              : <path d={ICONS[mark.icon!]} transform="translate(-10.5 -10.5) scale(0.875)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: mark.solid ? 'var(--color-page)' : paint }} />}
          </g>
        )
      })}
      {burst && Array.from({ length: 18 }, (_, i) => (
        <g key={i} style={{ transform: `translate(200px, 200px) rotate(${i * 20}deg)` }}>
          <circle className="ring-spark" r={i % 2 ? 7 : 4.5} style={{ fill: `var(--color-${['marigold', 'rose', 'leaf', 'sky'][i % 4]})`, animationDelay: `${(i % 3) * 50}ms` }} />
        </g>
      ))}
    </svg>
  )
}
