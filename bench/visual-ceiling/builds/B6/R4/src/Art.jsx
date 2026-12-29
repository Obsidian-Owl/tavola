import React from 'react'

export function Mark() {
  return <svg aria-hidden="true" viewBox="0 0 40 40" fill="currentColor">
    {[0,45,90,135].map(angle => <ellipse key={angle} cx="20" cy="20" rx="6" ry="20" transform={`rotate(${angle} 20 20)`} />)}
    <circle cx="20" cy="20" r="4" fill="var(--paper)"/>
  </svg>
}

const icons = {
  search: <><circle cx="10.5" cy="10.5" r="7.2"/><path d="m16 16 5 5"/></>,
  home: <path d="M3.5 10 12 3l8.5 7v10a1 1 0 0 1-1 1h-5v-7h-5v7h-5a1 1 0 0 1-1-1z"/>,
  faq: <><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.6 2.6 0 1 1 4.1 2.2Q12 12 12 13.7M12 17h.01" /></>,
  contacts: <><rect x="2" y="4.5" width="20" height="15" rx="2.5"/><path d="m3 6 9 7 9-7"/></>,
  arrow: <path d="M5 19 19 5M5 5h14v14"/>,
  down: <path d="M12 3v18m-8-8 8 8 8-8"/>,
  up: <path d="M12 21V3m-8 8 8-8 8 8"/>,
  link: <><path d="M10 13.9a5 5 0 0 0 7.3-.2l3-3a5 5 0 0 0-7-7l-1.6 1.6"/><path d="M14 10.1a5 5 0 0 0-7.3.2l-3 3a5 5 0 0 0 7 7l1.6-1.6"/></>,
  check: <path d="m4 12 5.5 5.5L20 6"/>,
  close: <path d="m5 5 14 14M19 5 5 19"/>,
  menu: <path d="M2 7.5h20m-20 9h20"/>,
  moon: <path d="M20.8 14.2a9 9 0 0 1-11-11A9.2 9.2 0 1 0 20.8 14.2Z"/>,
  sun: <><circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4"/></>,
}
export function Icon({name, size = 20}) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg>
}

export function Garden() {
  return <svg className="garden" viewBox="0 0 500 440" aria-hidden="true" fill="currentColor" strokeLinecap="round" strokeLinejoin="round">
    <g className="sparks">
      <path d="M89 58Q89 92 116 94Q88 96 83 128Q83 98 55 94Q82 91 89 58Z"/>
      <path d="M454 201Q455 225 478 229Q454 230 450 257Q449 232 430 228Q449 226 454 201Z"/>
      <path d="M-3 308Q-2 324 12 326Q-4 328-6 346Q-7 328-21 326Q-6 324-3 308Z"/>
      <path d="M421 57l16-23m-1 36 24-12M17 164l-12-17m28 9-4-21" fill="none" stroke="currentColor" strokeWidth="6"/>
    </g>
    <path d="M225 459Q207 328 298 190M200 459Q190 345 100 265" stroke="currentColor" fill="none" strokeWidth="15"/>
    <path d="M231 443C261 338 357 284 471 282C433 369 365 433 231 443ZM188 447C92 451 49 407 35 364Q140 351 188 447Z"/>
    <path d="M229 445Q319 342 424 305M190 448Q136 397 65 377" fill="none" stroke="var(--sky)" strokeWidth="3.5"/>
    <g className="blue-bloom" fill="var(--ink)">
      <path fill="var(--blue)" d="M293 80C321-4 427 9 392 107C484 78 499 197 403 193C472 264 366 328 327 231C305 330 193 294 246 213C143 254 118 135 218 139C126 73 246 -5 293 80Z"/>
      <g transform="rotate(12 304 154)">
        <g className="eyes">
          <ellipse cx="277" cy="134" rx="10.5" ry="23"/>
          <ellipse cx="326" cy="134" rx="10.5" ry="23"/>
        </g>
        <path fill="none" stroke="var(--ink)" strokeWidth="8" d="M247 165C259 213 330 225 359 161M239 169l15-8M352 157l14 8"/>
      </g>
    </g>
    <g transform="translate(-10 14) scale(.94)" fill="var(--ink)">
    <g className="orange-bloom">
      <path fill="var(--coral)" d="M92 191C108 125 182 157 150 214C213 200 225 277 161 279C202 332 130 364 109 305C87 376 17 329 57 282C-12 284-2 204 57 224C17 181 73 143 92 191Z"/>
      <g transform="rotate(-17 101 252)">
        <g className="eyes">
          <ellipse cx="90" cy="238" rx="6.5" ry="14"/>
          <ellipse cx="120" cy="238" rx="6.5" ry="14"/>
        </g>
        <path d="M73 257C83 287 129 290 140 255" stroke="var(--ink)" strokeWidth="6" fill="none"/>
      </g>
    </g>
    </g>
  </svg>
}

// Small ink drawings shared by the index and chapter openers.
const drawings = {
  questions: <>
    <g transform="rotate(-9 45 39)">
      <path fill="var(--butter)" d="M21 57C-5 38 9 5 46 6C95 5 98 64 48 66L19 77Z"/>
      <path strokeWidth="6" d="M35 27C36 10 66 17 54 30C51 34 44 33 44 41"/>
      <circle cx="44" cy="51" r="3.5" fill="currentColor" stroke="none"/>
    </g>
    <g className="reply">
      <g transform="rotate(8 82 67)">
        <path fill="#c9bbff" d="M102 82L106 93L86 87C38 91 41 42 81 42C114 40 124 69 102 82Z"/>
        <path className="dots" strokeWidth="7" d="M68 65h.1m13 0h.1m13 0h.1"/>
        <g className="smile">
          <path strokeWidth="6" d="M71 58v3m20-3v3"/>
          <path strokeWidth="4" d="M69 69q12 14 24 0"/>
        </g>
      </g>
    </g>
    <path d="M91 25l9-12m0 19 12-5" stroke="var(--text)" strokeWidth="4"/>
  </>,
  attention: <g transform="rotate(-10 60 50)">
    <path fill="var(--butter)" d="M60 5L74 21L93 16L92 35L109 46L95 60L99 81L76 79L62 95L48 79L26 85L27 63L10 53L26 38L23 16L45 22Z"/>
    <path strokeWidth="10" d="M60 30v22m0 15v.1"/>
  </g>,
  work: <>
    <g transform="rotate(-14 30 55)">
      <path fill="currentColor" d="M11 79Q12 56 30 55Q50 54 50 83Z"/>
      <path fill="currentColor" d="M30 23C10 21 10 52 30 51C48 50 47 24 30 23Z"/>
    </g>
    <g transform="rotate(17 91 55)" fill="currentColor">
      <circle cx="90" cy="38" r="14"/><path d="M69 81Q70 55 91 56Q108 57 110 80Z"/>
    </g>
    <path stroke="var(--tint)" strokeWidth="11" fill="var(--tint)" d="M34 86Q32 56 58 54Q91 53 87 86Z"/>
    <circle cx="59" cy="32" r="21" fill="var(--tint)" stroke="none"/>
    <path d="M34 87Q33 58 59 58Q87 58 86 87Z"/>
    <path d="M59 14C36 13 37 51 59 50C83 50 82 15 59 14Z" />
    <path d="M52 33q6 11 14 0" strokeWidth="3.8"/>
  </>,
  week: <g transform="rotate(-9 60 50)">
    <path fill="currentColor" d="M23 24 99 23 99 86 23 87Z"/>
    <path fill="var(--tint)" d="M18 19 94 18 94 81 17 82Z"/>
    <path d="M19 37 93 36M35 11l-.4 15M57 10v16M79 10l-.4 15"/>
    <path fill="currentColor" strokeWidth="2.8" d="m56 43 4.4 10.8 12 1-9.4 8 3 11L56 68l-11 6 2.9-11-9-8 12.4-1Z"/>
  </g>,
  tools: <>
    <g transform="rotate(-39 60 50)">
      <path d="M46 5h27l1 90H47Z"/>
      <path d="M47 19h13m-13 12h8m-8 12h13m-12 27h12m-12 12h8" strokeWidth="4"/>
    </g>
    <g transform="rotate(43 60 50)">
      <path fill="var(--tint)" d="M49 77 49 12Q49 4 60 4T71 12L71 77 60 96Z"/>
      <path d="M49 18h22M49 76l11-5 11 5M60 18v51"/>
      <path fill="currentColor" d="M55 88h10l-5 8Z"/>
    </g>
  </>,
  off: <>
    <path d="M14 65q10-6 21 0t23 0 23 0 24 0M27 79q10-6 21 0t23 0 22 0" />
    <path fill="currentColor" d="M34 64C32 30 86 26 87 63Q77 57 61 63T34 64Z"/>
    <path d="M59 10v14M30 18l8 12M11 39l13 5M88 17l-7 13m27 8-12 6"/>
  </>,
  hours: <g transform="rotate(10 60 50)">
    <path d="M60 19C14 19 14 87 60 87C105 87 105 19 60 19Z"/>
    <path d="M59 32v21l15 7M38 81l-6 9m49-10 7 10"/>
    <path fill="currentColor" d="M17 31Q10 8 38 8ZM81 8Q107 8 103 31Z"/>
  </g>,
  expenses: <g transform="rotate(-13 60 50)">
    <path d="M30 89V13l10 6 10-8 10 8 10-8 11 8 9-7 1 78-10-6-10 7-10-7-10 7-10-7Z"/>
    <path d="M73 36c-21-11-37 10-13 14s12 26-13 14M60 27v47"/>
  </g>,
  growth: <>
    <path d="M26 88Q57 84 93 88M58 85Q60 60 73 34M59 78Q52 58 39 52"/>
    <path fill="currentColor" d="M60 53Q57 13 101 9Q98 57 60 53ZM53 64Q16 68 16 31Q49 32 53 64Z"/>
    <path stroke="var(--tint)" strokeWidth="3.4" d="M59 54Q68 36 86 23M54 65 29 43"/>
  </>,
  values: <g transform="rotate(9 60 50)">
    <path fill="currentColor" d="M60 89C42 73 5 52 18 26C27 7 51 10 60 33C72 4 106 11 104 38Q102 61 60 89Z"/>
    <path stroke="var(--tint)" strokeWidth="4.5" d="M39 25q-12 3-11 16"/>
  </g>,
  mail: <g transform="rotate(-10 60 50)">
    <path d="M17 22h86l1 59H17Z M18 23l42 36 42-36M18 79l30-30m24 0 31 30"/>
    <path fill="currentColor" strokeWidth="2" d="M60 65Q32 44 48 38Q54 35 60 43Q70 30 76 43Q80 50 60 65Z"/>
  </g>,
  cursor: <><path fill="currentColor" d="M39 29 99 53 74 59 92 82 78 91 60 66 45 87Z"/><path d="M19 10l8 8M50 6l-2 10M16 39l11-1"/></>
}

export function Drawing({id}) {
  return <svg className="drawing" aria-hidden="true" viewBox="0 0 120 100" fill="none" stroke="currentColor" strokeLinejoin="round" strokeLinecap="round" strokeWidth="5">{drawings[id]}</svg>
}
