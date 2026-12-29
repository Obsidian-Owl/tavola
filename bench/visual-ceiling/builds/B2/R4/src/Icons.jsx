import React from 'react'

export function Wing({ size = 40, ...props }) {
  return (
    <svg
      viewBox="0 0 40 40"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
      {...props}
    >
      <path d="M1 4h9v15l-9 10zM12.5 20 26 4h13L12 36H0zM20 30l6.5-8L39 36H25z" />
    </svg>
  )
}

const paths = {
  pointer: 'M5 4l6 16 2.5-6.5L20 11 5 4ZM14 14l6 6',
  calendar:
    'M6 5h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM8 3v4m8-4v4M4 10h16',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3.5 2',
  timer:
    'M19.8 13.6a7.8 7.8 0 1 1-15.6 0 7.8 7.8 0 1 1 15.6 0ZM12 13.6 15 10M10 2h4m-2 0v3.5m6 2.5 2-2',
  team: 'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 20v-1a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v1m1-15.7a4 4 0 0 1 0 7.4m2 3.5a4 4 0 0 1 3 3.8v1',
  alert:
    'M10.5 4.4a1.75 1.75 0 0 1 3 0l8.2 14a1.75 1.75 0 0 1-1.5 2.6H3.8a1.75 1.75 0 0 1-1.5-2.6l8.2-14ZM12 9v5m0 3v.1',
  card: 'M12 19H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5M2 10h20M16 15l5.5 5.5M21.5 15 16 20.5',
  pulse: 'M2 12h5l3-9 4 18 3-9h5',
  shop: 'M4 12v8h16v-8M2 9l2-6h16l2 6a3.35 3.35 0 0 1-6.67 0 3.34 3.34 0 0 1-6.66 0A3.35 3.35 0 0 1 2 9Zm6.67 0 .83-6m5 0 .83 6M10 20v-5h4v5',
  refund:
    'M3 4v5h5M3.6 8A9 9 0 1 1 3 15M14.5 8.5H11a1.75 1.75 0 0 0 0 3.5h2a1.75 1.75 0 0 1 0 3.5H9.5M12 7v1.5m0 7V17',
  print: 'M6 8V3h12v5M6 17H3V9a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v8h-3m-12-3h12v7H6zm11-3h1',
  up: 'M12 20V4m-7 7 7-7 7 7',
  menu: 'M3 6h18M3 12h18M3 18h18',
  close: 'M5 5l14 14M5 19 19 5',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6M10 7.5v3m0 2v.1',
  check: 'm4 13 5 5L20 6',
  copy: 'M9 9h11v12H9zM15 6V3H3v12h3',
}

export function Icon({ name, size = 20 }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  )
}
