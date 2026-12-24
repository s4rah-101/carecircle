/** CareCircle's artwork: one warm light at the centre, with the people around it. Decorative. */
export function CareOrb({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="orb-halo">
          <stop offset=".35" stopColor="#8fc4ff" stopOpacity=".55" />
          <stop offset="1" stopColor="#8fc4ff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="orb-body" cx=".36" cy=".3" r=".8">
          <stop stopColor="#e9f4ff" />
          <stop offset=".28" stopColor="#9fc3f2" />
          <stop offset=".62" stopColor="#3f6fc0" />
          <stop offset="1" stopColor="#0d2363" />
        </radialGradient>
        <radialGradient id="orb-core">
          <stop stopColor="#fff3d9" />
          <stop offset=".3" stopColor="#ffc46b" stopOpacity=".95" />
          <stop offset="1" stopColor="#ff9d4d" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="orb-ring">
          <stop stopColor="#bfe6ff" stopOpacity=".15" />
          <stop offset=".5" stopColor="#dff3ff" />
          <stop offset="1" stopColor="#86dcec" stopOpacity=".25" />
        </linearGradient>
        <radialGradient id="orb-bead" cx=".35" cy=".3" r=".8">
          <stop stopColor="#fff" />
          <stop offset=".45" stopColor="#a8dcf5" />
          <stop offset="1" stopColor="#2b5db0" />
        </radialGradient>
        {/* Each half-plane lets a ring pass behind the sphere, then in front of it. */}
        <clipPath id="orb-back"><rect x="-200" y="-200" width="400" height="200" /></clipPath>
        <clipPath id="orb-front"><rect x="-200" y="0" width="400" height="200" /></clipPath>
      </defs>
      <circle cx="200" cy="200" r="195" fill="url(#orb-halo)" />
      <g transform="translate(200 200)" fill="none" stroke="url(#orb-ring)">
        <g transform="rotate(-24)" clipPath="url(#orb-back)"><ellipse rx="172" ry="52" strokeWidth="5" /></g>
        <g transform="rotate(28)" clipPath="url(#orb-back)"><ellipse rx="150" ry="40" strokeWidth="2.5" /></g>
      </g>
      <circle cx="200" cy="200" r="98" fill="url(#orb-body)" />
      <circle cx="212" cy="214" r="66" fill="url(#orb-core)" />
      <ellipse cx="166" cy="146" rx="30" ry="17" fill="#fff" opacity=".45" transform="rotate(-35 166 146)" />
      <g transform="translate(200 200)" fill="none" stroke="url(#orb-ring)">
        <g transform="rotate(-24)" clipPath="url(#orb-front)"><ellipse rx="172" ry="52" strokeWidth="5" /></g>
        <g transform="rotate(28)" clipPath="url(#orb-front)"><ellipse rx="150" ry="40" strokeWidth="2.5" /></g>
      </g>
      <circle cx="357" cy="130" r="17" fill="url(#orb-bead)" />
      <circle cx="82" cy="292" r="22" fill="url(#orb-bead)" />
      <circle cx="292" cy="308" r="13" fill="url(#orb-bead)" />
    </svg>
  )
}
