import React from 'react'

const paths = {
  back: 'M20 12H4m7-7-7 7 7 7',
  next: 'M4 12h16m-7-7 7 7-7 7',
  full: 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5',
  restore: 'M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5',
  notes:
    'M5 3.5h14q1.5 0 1.5 1.5v10L15 20.5H5q-1.5 0-1.5-1.5V5q0-1.5 1.5-1.5ZM15 20v-4q0-1 1-1h4M8 8h8m-8 4h5',
  close: 'M6 6l12 12M6 18 18 6',
  pen: 'm4 20 1-5L17 3q1-1 2 0l2 2q1 1 0 2L9 19l-5 1ZM15 5l4 4M5 15l4 4',
  nib: 'm10 5 9 9-4 5-13 3 3-13ZM2 22l7-7m3-2a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM10 5l3-3 9 9-3 3',
  type: 'M4 7V4h16v3m-8-3v16m-4 0h8',
  eraser: 'm3 16 11-12q1-1 2 0l5 5q1 1 0 2l-9 10H8ZM8 11l7 7m-3 3h9',
  link: 'm9 15 6-6m-5-2 3-3a5 5 0 0 1 7 7l-3 3m-3 3-3 3a5 5 0 0 1-7-7l3-3',
  sync: 'M20 10a8 8 0 0 0-14-3L4 10m0-6v6h6m-6 4a8 8 0 0 0 14 3l2-3m0 6v-6h-6',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
  share: 'M12 15V2m-5 5 5-5 5 5M7 10H4v11h16V10h-3',
  left: 'M15 5 8 12l7 7',
  undo: 'M4 10h10a6 6 0 0 1 0 12M4 10l5-5m-5 5 5 5',
  grid: 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
  check: 'm4 12 5 5L20 6',
}

export function Icon({ name }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  )
}

export function Sun() {
  return (
    <svg className="sun" viewBox="-24 -24 48 48" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} transform={`rotate(${i * 30})`} fill="currentColor" d="M-2.6-23h5.2L2 0h-4Z" />
      ))}
    </svg>
  )
}

export function Circle({ children, wide = false }) {
  return (
    <span className="circle">
      {children}
      {wide ? (
        <svg viewBox="0 0 300 108" preserveAspectRatio="none" aria-hidden="true">
          <path pathLength="1" d="M209 6C103 0 8 10 4 52S96 107 197 102C261 99 297 86 296 53S246 1 169 5" />
        </svg>
      ) : (
        <svg viewBox="0 0 150 150" preserveAspectRatio="none" aria-hidden="true">
          <path pathLength="1" d="M100 10C43 7-6 60 10 109c16 51 110 29 129-26C159 23 104-13 41 29" />
          <path pathLength="1" d="M75 14C-20 36-13 165 92 131c33-11 61-52 49-87" />
        </svg>
      )}
    </span>
  )
}

export function Underline({ children }) {
  return (
    <span className="underline">
      {children}
      <svg viewBox="0 0 300 22" preserveAspectRatio="none" aria-hidden="true">
        <path d="M1 16Q95 -3 279 4L257 6l39 2-7 2 11 2Q169 8 9 21Z" />
      </svg>
    </span>
  )
}

// The paper aeroplane and its trail share the same pen strokes on the notebook and the close.
export function Plane({ closing = false }) {
  return (
    <svg className="plane" viewBox="0 0 640 382" fill="none" aria-hidden="true">
      <defs>
        <pattern
          id="hatch"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(33)"
        >
          <path d="M0 0V6" stroke="#392921" strokeWidth="2.6" />
        </pattern>
        <linearGradient id="wing" x2=".45" y2="1">
          <stop stopColor="#ffab4b" />
          <stop offset="1" stopColor="#ff5a17" />
        </linearGradient>
        <filter id="ink" x="-10%" y="-12%" width="120%" height="124%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".052" numOctaves="3" result="grain" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="grain"
            scale="4.5"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
      <g stroke="#24211f" strokeLinecap="round" strokeWidth="3.7" strokeDasharray="11 13">
        {closing ? (
          <>
            <path className="trail wide" d="M-405 221C-239 180 57 435 175 315C259 225 149 186 142 265S261 345 337 252" />
            <path className="trail tall" d="M74 -59C-20 116 38 350 157 306C223 282 190 199 147 249S203 397 337 252" />
          </>
        ) : (
          <path className="trail" d="M-22 292C88 388 230 307 187 248c-43-56-147 103 26 83 43-6 89-38 124-79" />
        )}
      </g>
      <g stroke="#24211f" strokeLinecap="round" strokeLinejoin="round" filter="url(#ink)">
        <g className="wings">
          <g strokeWidth="4.4">
            <path fill="#ff9752" d="M226 147Q389 96 566 26L461 275l-73-62-59 29-7-72Z" />
            <path fill="#ffbd79" d="M224 146Q420 82 567 25L324 173Z" />
            <path fill="#fb5016" d="m325 172 241-146-237 216Z" />
            <path fill="#34271e" d="m329 242 37-57 35 24Z" />
            <path fill="url(#wing)" d="M364 187 567 25Q498 186 462 277Z" />
          </g>
          <path d="M324 172 567 25 361 187l-32 55Z" fill="url(#hatch)" strokeWidth="1.5" />
          <path
            strokeWidth="1.7"
            d="M216 150Q390 91 565 23m-99 252 47-120M363 191l99 87m-142-105 5 64m0-61L542 44m-180 141L559 32M226 150l91 25"
          />
          <path stroke="#fff2cb" strokeWidth="3" d="m378 185 148-120m-68 197 32-78M255 143l162-56" />
          <path className="streaks" strokeWidth="3.5" d="m254 203 42-18m-65 58 71-40m78 62 22-21m-8 34 19-20" />
        </g>
        <path className="star" strokeWidth="3" d="M150 89q24 3 25-25 0 27 23 26-24 2-25 25 0-23-23-26Z" />
        <path
          className="star lower"
          strokeWidth="3"
          d="M516 290q21 0 23-24 1 23 20 24-20 3-21 23-1-21-22-23Z"
        />
        <path className="rays" stroke="#fc571c" strokeWidth="5" d="m463 42-26-27m50 16-10-29m96 119 35-4m-45 24 30 10" />
      </g>
    </svg>
  )
}

// Notebook sketches for ink conversion, linked pages and sharing.
export function FeatureArt({ name }) {
  return (
    <svg className="sketch" viewBox="0 0 220 132" fill="none" stroke="currentColor"
      strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.6" aria-hidden="true">
      <defs>
        <pattern id={name} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(34)">
          <path d="M1 0v5" strokeWidth="1.4" />
        </pattern>
      </defs>
      {name === 'nib' && (
        <>
          <path d="M6 108q16-20 23-11t22-5q7-8 4 3t16-7" stroke="var(--accent)" strokeWidth="4" />
          <g transform="rotate(35 73 54)">
            <path d="M56 46l5-32h25l5 32z" fill="var(--accent)" />
            <path d="M61 41l4-22m0 23 4-23" stroke="#fff4d9" strokeWidth="2" />
            <path d="M56 53L48 75q16 13 25 40 10-28 26-40l-9-22Z" fill="var(--sheet)" />
            <path d="M73 115q10-29 26-40l-9-22h-6l5 21z" fill="url(#nib)" strokeWidth="1.4" />
            <path d="M73 113V80" />
            <circle cx="73" cy="75" r="5" fill="var(--accent)" />
            <rect x="51" y="44" width="44" height="10" rx="4" fill="var(--sheet)" />
          </g>
          <path d="M93 71q12-8 29-6l-9-8m9 8-9 9" stroke="var(--accent)" />
          <text x="133" y="90" fill="currentColor" stroke="none" fontFamily="Inter" fontSize="54" fontWeight="590" letterSpacing="-4">Aa</text>
          <path d="M134 103q32-5 64-2" stroke="var(--accent)" strokeWidth="4" />
        </>
      )}
      {name === 'link' && (
        <>
          {[0, 1].map((i) => (
            <g key={i} transform={i ? 'translate(134 35) rotate(10 34 40)' : 'translate(20 15) rotate(-10 34 40)'}>
              <path d="M5 5h68v82H5z" fill="url(#link)" />
              <path d="M0 0h51l17 17v65H0z" fill="var(--sheet)" />
              <path d="M51 0v17h17" fill="var(--accent)" />
              <path d="M12 19l24-1M12 31l42-1M12 43h36M12 55l28-1" strokeWidth="2" />
            </g>
          ))}
          <g transform="rotate(-33 110 67)" strokeWidth="10">
            <path d="M99 83H82a16 16 0 0 1 0-32h18q13 0 16 11m6-11h16a16 16 0 0 1 0 32h-18q-13 0-16-11" stroke="var(--accent)" />
            <path d="M94 67h32" stroke="var(--card)" strokeWidth="15" />
            <path d="M94 67h32" strokeWidth="7" />
          </g>
          <path d="M96 23l-3-12m12 16 5-11m9 95 6 11m-15-15-4 11" stroke="var(--accent)" />
        </>
      )}
      {name === 'sync' && (
        <>
          <g transform="rotate(-8 76 66)">
            <rect x="39" y="22" width="75" height="94" rx="10" fill="url(#sync)" />
            <rect x="36" y="18" width="75" height="94" rx="10" fill="var(--sheet)" />
            <path d="M48 36h36M48 48h47M48 60h26M48 72h30M66 104h16" />
          </g>
          <g transform="rotate(9 158 77)">
            <rect x="136" y="46" width="45" height="73" rx="8" fill="url(#sync)" />
            <rect x="133" y="43" width="45" height="73" rx="8" fill="var(--sheet)" />
            <path d="M143 61h18m-18 10h25m-25 10h14m-7 29h12" />
          </g>
          <path d="M97 24q39-33 72 6l-3-16m3 16-17-1M147 99q-34 39-71-3l4 18m-4-18 19 1" stroke="var(--accent)" strokeWidth="6" />
        </>
      )}
    </svg>
  )
}

export function Tablet({ dates, search = false }) {
  return (
    <div
      className="mockup"
      role="img"
      aria-label={
        search
          ? 'Lumen highlights “Launch” in a handwritten plan and links each date on the tablet.'
          : 'A tablet and stylus with a handwritten launch plan and a sketched paper aeroplane.'
      }
    >
      <div className="device">
        <div className="screen">
          {search ? (
            <div className="search-bar">
              <Icon name="left" />
              <span><Icon name="search" />Launch</span>
              <Icon name="close" />
            </div>
          ) : (
            <div className="tools">
              <Icon name="left" />
              <Icon name="grid" />
              <i />
              <b>
                <Icon name="nib" />
              </b>
              <Icon name="pen" />
              <Icon name="eraser" />
              <Icon name="type" />
              <Icon name="link" />
              <i />
              <Icon name="search" />
              <Icon name="share" />
            </div>
          )}
          <div className="paper">
            <div className="handtitle">
              <Underline>{search ? <mark>Launch</mark> : 'Launch'} plan</Underline>
            </div>
            <Plane />
            {search ? (
              <ol className="matches">
                {dates.map(([name, date], i) => (
                  <li key={name}>
                    <span className="box">{!i && <Icon name="check" />}</span>
                    <span>{i === 1 ? <>Public <mark>launch</mark></> : name}</span>
                    <span className="linked"><Icon name="link" />{date}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <div className="tasks">
                <span className="box"><Icon name="check" /></span>
                {dates[0][0]}
                <svg viewBox="0 0 80 30" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                  <path d="M4 17Q43 10 72 15M60 4l14 11-16 11" />
                </svg>
                <span>{dates[0][1]}</span>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="stylus">
        <div />
      </div>
    </div>
  )
}
