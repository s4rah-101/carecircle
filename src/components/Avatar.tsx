import { useCircle } from '../lib/circle'

/** A person's initial in the colour that is theirs all over CareCircle. */
export function Avatar({ id, name, className = 'size-10' }: { id: string | null; name: string; className?: string }) {
  const { colourOf } = useCircle()
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full font-semibold text-page ${className}`} style={{ background: colourOf(id) }}>
      {name.trim().charAt(0).toUpperCase()}
    </span>
  )
}
