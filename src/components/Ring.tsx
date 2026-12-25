export type Arc = { key: string; colour: string | null; loose?: boolean; active?: boolean; filling?: string }

/**
 * CareCircle's one drawing: a circle made of everyone's parts. Gaps close as things get done,
 * and when it is whole the pieces join up. Decorative; the words and controls sit on top.
 */
export function Ring({ arcs, whole = false, className = '' }: { arcs: Arc[]; whole?: boolean; className?: string }) {
  const step = 360 / Math.max(1, arcs.length)
  const gap = whole ? 0 : arcs.length > 1 ? Math.min(9, step / 2.5) : 0
  const arc = (length: number, turn: number) => ({ strokeDasharray: `${length} ${360 - length}`, transform: `rotate(${turn - 90}deg)` })
  return (
    <svg viewBox="0 0 400 400" className={`ring-drawing overflow-visible ${className}`} fill="none" strokeWidth="12" strokeLinecap={whole ? 'butt' : 'round'} aria-hidden="true">
      {arcs.length === 0 && <circle cx="200" cy="200" r="176" className="stroke-gap" />}
      {arcs.map(({ key, colour, loose, active, filling }, i) => (
        <g key={key}>
          <circle
            cx="200" cy="200" r="176" pathLength={360}
            className={colour ? '' : loose ? 'stroke-loose' : 'stroke-gap'}
            style={{ ...arc(step - gap, i * step + gap / 2), ...(colour && { stroke: colour }), strokeWidth: active ? 22 : loose ? 4 : undefined }}
          />
          {!colour && (
            <circle
              cx="200" cy="200" r="176" pathLength={360} className="ring-fill"
              style={{ ...arc(filling ? step - gap : 0.01, i * step + gap / 2), stroke: filling, strokeWidth: active ? 22 : undefined, opacity: filling ? 1 : 0 }}
            />
          )}
        </g>
      ))}
    </svg>
  )
}
