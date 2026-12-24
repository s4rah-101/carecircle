// "Bearded Man Showing Papers to a Couple", Kampus Production, Pexels licence (free to use and edit).
import family from '../assets/family.jpg'

/**
 * A family going through papers together, fixed behind the whole page and darkening towards the bottom.
 * Put it inside an "on-photo" element so panels are solid enough to read. "left" keeps the faces clear of a form on the right.
 */
export function FamilyPhoto({ left = false }: { left?: boolean }) {
  return (
    <div className="fixed inset-0 -z-1 m-0! isolate" aria-hidden="true">
      <img
        src={family}
        alt=""
        className={`h-3/5 w-full object-cover object-[46%_0%] brightness-60 mask-b-from-50% ${
          left ? 'md:h-full md:w-3/4 md:object-[40%_0%] md:mask-b-from-100% md:mask-r-from-60%' : 'sm:h-full sm:object-top sm:mask-none'
        }`}
      />
      <div className="absolute inset-0 bg-[#2560b4] opacity-55 mix-blend-color" />
      <div className="absolute inset-0 bg-linear-to-b from-page/45 via-page/60 to-page/90" />
    </div>
  )
}
