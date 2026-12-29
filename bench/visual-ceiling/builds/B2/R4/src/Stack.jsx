import React from 'react'
import { Wing } from './Icons'

const range = (n) => Array.from({ length: n }, (_, i) => i)
const top = 'M-126 -5L-9 -68Q0 -73 9 -68L126 -5Q135 0 126 5L9 68Q0 73 -9 68L-126 5Q-135 0 -126 -5Z'
const side = 'M-130.5 0V37Q-130.5 40 -126 42L-9 105Q0 110 9 105L126 42Q130.5 40 130.5 37V0Z'

function Slab({ base = false }) {
  const prefix = base ? 'base' : 'lid'
  return (
    <g>
      <path d={side} fill={`url(#${prefix}Side)`} />
      <path
        d={top}
        fill={`url(#${prefix}Top)`}
        stroke={base ? '#7193ff' : '#859eff'}
        strokeWidth="1.4"
      />
      <path
        d="M-130 0Q-130 3 -126 5L-9 68Q0 73 9 68L126 5Q130 3 130 0"
        fill="none"
        stroke="#adc7ff"
        strokeWidth="1.2"
      />
      <path
        d="M-130 32Q-130 35 -126 37L-9 100Q0 105 9 100L126 37Q130 35 130 32"
        fill="none"
        stroke="#091658"
        strokeOpacity=".7"
      />
      <g transform="matrix(1 .538 0 1 -117 17)">
        {range(3).map((i) => (
          <rect
            key={i}
            x={i * 9}
            width="5"
            height="9"
            rx="2"
            fill={i === 2 ? '#5bc7ff' : 'white'}
          />
        ))}
        <rect x="47" y="-2" width="53" height="13" rx="2.5" fill="#071c83" />
        {range(10).map((i) => (
          <rect key={i} x={50 + i * 5} width="2" height="9" rx="1" fill="#4464f0" />
        ))}
      </g>
      <g transform="matrix(1 -.538 0 1 19 73)">
        {range(12).map((i) => (
          <rect key={i} x={i * 4.6} width="2.5" height="14" rx="1" fill="#020c54" />
        ))}
        {range(2).map((i) => (
          <rect
            key={i}
            x={72 + i * 14}
            y={2}
            width="10"
            height="9"
            rx="1"
            fill="#020c54"
            stroke="#4564da"
          />
        ))}
      </g>
      {!base && (
        <>
          <path d={top} transform="scale(.9)" stroke="white" strokeOpacity=".24" fill="none" />
          <g transform="matrix(.91 .49 -.91 .49 0 -34)" color="white">
            <Wing size={70} />
          </g>
          {[-1, 1].map((d) => (
            <g key={d} fill="#bcd6ff">
              <ellipse cx={d * 107} cy="0" rx="3" ry="1.6" />
              <ellipse cx="0" cy={d * 57} rx="3" ry="1.6" />
            </g>
          ))}
        </>
      )}
    </g>
  )
}

const fragments = [
  [84, 23, 9],
  [109, -15, 12],
  [105, 21, 6],
  [95, 43, 7],
  [130, 6, 10],
  [141, 40, 8],
  [138, -29, 7],
  [166, -12, 6],
  [169, 20, 12],
  [189, 59, 5],
  [217, 9, 6],
  [199, -27, 3],
  [145, 66, 3],
  [122, -50, 3],
  [-149, -9, 7],
  [-166, 31, 5],
  [-193, -4, 3],
  [-144, 54, 3],
  [-69, 90, 4],
  [61, 80, 4],
  [210, 29, 3],
]
function Fault() {
  return (
    <g>
      <path d={top} transform="scale(1.18)" fill="#ff3447" filter="url(#bloom)" />
      <path d="M-130 0V32L0 102V70Z" fill="url(#hotFace)" />
      <path d="M0 70V102L70 64V54L86 45V34L62 31Z" fill="#c91836" />
      <path
        d="M-130 0L0 -70L91 -21L72 -11L88 -2L62 12L77 20L57 31L66 35L0 70Z"
        fill="url(#hotTop)"
        stroke="#ff8c83"
      />
      <path
        d="M88 -2V10L74 18L62 12ZM77 20V31L67 37L57 31ZM91 -21V-10L83 -5L72 -11Z"
        fill="#e42139"
      />
      <g transform="matrix(1 .538 0 1 -120 10)" fill="white">
        <rect y="6" width="18" height="3" />
        <rect x="22" y="6" width="6" height="3" />
        {range(13).map((i) => (
          <rect key={i} x={45 + i * 5} y="3" width="2" height="11" fill="#cb1337" />
        ))}
      </g>
      <g stroke="#ff3f45" strokeLinecap="round">
        {[
          [82, 16, 45],
          [117, -32, 39],
          [111, 30, 51],
          [144, 53, 28],
          [166, 4, 72],
          [142, 12, 55],
          [-206, 13, 69],
          [-180, 22, 19],
          [-154, 42, 46],
          [176, -19, 11],
        ].map(([x, y, w], i) => (
          <path
            d={`M${x} ${y}h${w}`}
            key={i}
            strokeWidth={i % 3 === 0 ? 2 : 1}
            opacity={i % 2 ? 0.95 : 0.55}
          />
        ))}
      </g>
      {fragments.map(([x, y, s], i) => (
        <g transform={`translate(${x} ${y}) scale(${s})`} key={i}>
          <g className="fragment" style={{ animationDelay: `-${i * 0.61}s` }}>
            <path d="M-1 0 0 -.54 1 0 0 .54Z" fill="#ff7468" />
            <path d="M-1 0 0 .54V1.65L-1 1.1Z" fill="#ff3a35" />
            <path d="M1 0 0 .54V1.65L1 1.1Z" fill="#cf1539" />
          </g>
        </g>
      ))}
    </g>
  )
}

function Circuit() {
  return (
    <g fill="none" stroke="currentColor">
      <rect width="660" height="440" fill="url(#wire)" stroke="none" opacity=".35" />
      {[-1, 1].map((dir) => (
        <g key={dir} transform={`translate(330 0) scale(${dir} 1)`}>
          <path
            d="M80 294l110 59h47l90 48M0 350l111 60h43l85 46M100 265l91 49 64-34h80M56 117 179 51h40l92-50M125 128l95-51h110M100 240l115-62h56l63-34"
            strokeWidth="1.2"
          />
          <path d="M0 378 328 201M0 318 324 144M130 344V47M0 89 221 208V46" strokeDasharray="3 5" />
          {[
            [190, 353],
            [191, 314],
            [220, 77],
            [215, 178],
            [111, 410],
            [130, 47],
            [255, 280],
            [179, 51],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="3.5" fill="var(--paper)" strokeWidth="1.5" />
          ))}
          {[
            [153, 121],
            [200, 258],
            [80, 387],
            [268, 124],
            [59, 45],
          ].map(([x, y], i) => (
            <path d={`M${x - 5} ${y}h10m-5 -5v10`} stroke="var(--blue)" strokeWidth="1.2" key={i} />
          ))}
        </g>
      ))}
    </g>
  )
}

export default function Stack() {
  return (
    <svg className="stack" viewBox="0 0 660 440" fill="none" aria-hidden="true">
      <defs>
        <pattern id="wire" width="60" height="32.3" patternUnits="userSpaceOnUse">
          <path d="M0 0 60 32.3M0 32.3 60 0" stroke="currentColor" strokeWidth=".8" />
        </pattern>
        <radialGradient id="fade">
          <stop offset=".55" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id="gridFade">
          <rect width="660" height="440" fill="url(#fade)" />
        </mask>
        <filter id="bloom" x="-60%" y="-90%" width="220%" height="300%">
          <feGaussianBlur stdDeviation="15" />
        </filter>
        {Object.entries({
          lidTop: ['#809fff', '#345cff', '#2245f4'],
          baseTop: ['#13238a', '#1d39df', '#5b85ff'],
          hotTop: ['#ce1137', '#ff3428', '#ff6c53'],
          hotFace: ['#ff543b', '#ff2636', '#f02142'],
          lidSide: ['#325bf7', '#1439ce', '#0d1b93', '#1a32c4'],
          baseSide: ['#2034bb', '#111e8f', '#080f5b', '#142688'],
        }).map(([id, colors]) => (
          <linearGradient
            key={id}
            id={id}
            x2={colors.length === 4 ? 1 : 0.4}
            y2={colors.length === 4 ? 0 : 1}
          >
            {colors.map((c, i) => (
              <stop
                key={c}
                stopColor={c}
                offset={(colors.length === 4 ? [0, 0.485, 0.515, 1] : [0, 0.62, 1])[i]}
              />
            ))}
          </linearGradient>
        ))}
      </defs>
      <g mask="url(#gridFade)">
        <Circuit />
      </g>
      <g transform="translate(330 0)">
        <path
          d={top}
          transform="translate(0 331) scale(1.08)"
          fill="#3455f2"
          opacity=".24"
          filter="url(#bloom)"
        />
        <path
          d={top}
          transform="translate(0 337) scale(1.12)"
          stroke="currentColor"
          strokeDasharray="4 4"
        />
        <g transform="translate(0 281)">
          <Slab base />
        </g>
        <path d="M-130 108V281M130 108V281M0 175V350" stroke="#6484ff" strokeDasharray="3 4" />
        <g transform="translate(0 195)">
          <Fault />
        </g>
        <g transform="translate(0 103)">
          <g className="lid">
            <Slab />
          </g>
        </g>
      </g>
    </svg>
  )
}
