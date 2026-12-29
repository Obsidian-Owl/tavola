import React from 'react'

const symbols = {
  compare: (
    <>
      <rect x="2.5" y="4" width="7.5" height="16" rx="2" />
      <rect x="14" y="4" width="7.5" height="16" rx="2" />
    </>
  ),
  moon: <path d="M20.7 14.1A9 9 0 0 1 9.9 3.3a9 9 0 1 0 10.8 10.8Z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
    </>
  ),
  check: <path d="m4.5 12.5 5 5L20 6.5" />,
  fail: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12h8" />
    </>
  ),
  seats: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1m0-15.5a3.5 3.5 0 0 1 0 7M18 14a5 5 0 0 1 4 5v1" />
    </>
  ),
  storage: (
    <>
      <ellipse cx="12" cy="5.5" rx="8.5" ry="3.5" />
      <path d="M3.5 5.5v13c0 4.7 17 4.7 17 0v-13M3.5 12c0 4.7 17 4.7 17 0" />
    </>
  ),
  audit: (
    <>
      <path d="m12 2 8 3v6q0 7-8 11-8-4-8-11V5Z" />
      <path d="m9 11.5 2 2 4.5-5" />
    </>
  ),
  reset: <path d="M3.5 9a8.5 8.5 0 1 1 .6 8M3.5 3.5V9H9" />,
  plus: <path d="M5 12h14m-7-7v14" />,
  minus: <path d="M5 12h14" />,
  save: <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1Z" />,
  down: <path d="m6 9 6 6 6-6" />,
  close: <path d="m6 6 12 12M6 18 18 6" />,
  trash: <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />,
}
export default function Icon({ name, size = 18 }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === 'check' ? 2.6 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {symbols[name]}
    </svg>
  )
}
