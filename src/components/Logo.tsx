/** `short` leaves out the name on phones, where the language menu needs the room. */
export function Logo({ short }: { short?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 text-xl font-semibold tracking-tight">
      <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="size-7" />
      <span className={short ? 'max-sm:sr-only' : ''}>CareCircle</span>
    </span>
  )
}
