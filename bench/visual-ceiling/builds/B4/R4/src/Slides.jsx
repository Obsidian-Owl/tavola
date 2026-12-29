import React from 'react'
import { Circle, FeatureArt, Icon, Plane, Tablet, Underline } from './Art'

const minutes = [312, 298, 260, 221, 190, 166, 151, 139, 128, 121, 117, 115]

const dates = [
  ['Beta', '9 March'],
  ['Public launch', '20 April'],
  ['Teams', '1 June'],
]

function Cover() {
  return (
    <>
      <div className="cover-copy">
        <div className="eyebrow">
          Launch briefing <span /> 9 March 2027
        </div>
        <h1>
          Lumen
          <br />
          Notes <Circle>3</Circle>
        </h1>
        <p>
          <em>Think on paper.</em>
        </p>
      </div>
      <Tablet dates={dates} />
    </>
  )
}

function Problem() {
  return (
    <div className="content">
      <h2 className="eyebrow">The problem</h2>
      <div className="lost">
        <p>Teams lose</p>
        <strong>
          5.2 <em>hours</em>
        </strong>
        <p>a week hunting for notes.</p>
      </div>
      <div className="unread build">
        <svg
          viewBox="0 0 380 145"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
        >
          <path
            pathLength="1"
            d="M-5 119C68 92 140 124 195 64S149-24 116 48s-30 105 84 61S225-2 126 81 314 64 263 32s-179 83-56 102S307 60 257 43 192 98 224 98 352 27 253 48s-67 99 31 76q48-12 98-8"
          />
        </svg>
        <p>
          <b>61%</b> of meeting notes are never read again.
        </p>
      </div>
    </div>
  )
}

function Product() {
  return (
    <>
      <div className="content">
        <div className="eyebrow">Lumen Notes 3</div>
        <h2>
          Handwriting
          <br /> on any <em>tablet.</em>
        </h2>
        <p>
          Lumen Notes 3 turns your handwriting into linked, <Underline>searchable</Underline> notes.
        </p>
      </div>
      <Tablet dates={dates} search />
    </>
  )
}

const features = [
  [
    'nib',
    'Ink to text',
    <>
      In <b>41</b> languages.
    </>,
  ],
  ['link', 'Links', 'They find themselves.'],
  [
    'sync',
    'Shared pages',
    <>
      Sync in under <b>200 ms</b>.
    </>,
  ],
]

function Features() {
  return (
    <div className="content">
      <h2>
        Three <em>features.</em>
      </h2>
      <div className="cards">
        {features.map(([icon, title, desc]) => (
          <div className="card build" key={title}>
            <FeatureArt name={icon} />
            <h3>{title}</h3>
            <p>{desc}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

const flow = ['Write', 'Read', 'Link', 'Share']

function Sample({ step }) {
  const date = dates[0][1]
  return (
    <div className="sample" aria-hidden="true">
      {step === 'Write' && <Underline>{date}</Underline>}
      {step === 'Read' && (
        <>
          <svg viewBox="0 0 180 76" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
            <path d="M20 3H9Q3 3 3 9V22M160 3h11q6 0 6 6v13M3 54v13q0 6 6 6h11m140 0h11q6 0 6-6V54" />
          </svg>
          {date}
        </>
      )}
      {step === 'Link' && <span className="linked"><Icon name="link" />{date}</span>}
      {step === 'Share' && <Plane />}
    </div>
  )
}

function Process() {
  return (
    <div className="content">
      <h2>
        How it <em>works.</em>
      </h2>
      <div className="flow">
        {flow.map((name, i) => (
          <div className="step build" key={name}>
            <Sample step={name} />
            <h3>{name}</h3>
            {i < 3 && (
              <svg
                className="connector"
                viewBox="0 0 160 40"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 32Q68-9 151 24" strokeDasharray="4 8" />
                <path d="m138 9 17 16-22 5" />
              </svg>
            )}
          </div>
        ))}
      </div>
      <p className="build">
        <b>You write.</b> Lumen reads&nbsp;it, links&nbsp;it and shares&nbsp;it.
      </p>
    </div>
  )
}

function Reopened({ label, value }) {
  return (
    <div className="build" style={{ '--share': value }}>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  )
}

function Proof() {
  return (
    <div className="content">
      <div className="eyebrow">
        12-week pilot <span /> 340 people
      </div>
      <h2>
        Search time fell <em>63%.</em>
      </h2>
      <p>Notes reopened</p>
      <div className="comparison">
        <Reopened label="Before" value="39%" />
        <svg viewBox="0 0 200 100" aria-hidden="true">
          <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="6">
            <path d="M4 78Q63 6 186 37" pathLength="1" />
            <path d="M145 8l43 29-50 22" pathLength="1" />
          </g>
        </svg>
        <Reopened label="After" value="77%" />
      </div>
    </div>
  )
}

function Results() {
  const height = 340
  const width = (minutes.length - 1) * 100
  const yPercent = (value) => ((height - value) / height) * 100 + '%'
  const points = minutes.map((m, i) => [i * 100, height - m])
  const line = points.map(([x, y]) => x + ',' + y).join(' ')
  return (
    <div className="content">
      <div className="eyebrow">Pilot results by week</div>
      <h2>
        Search <em>minutes</em> per person
      </h2>
      <figure className="chart" aria-label="Weekly search minutes per person">
        {[0, 100, 200, 300].map((n) => (
          <div className="guide" aria-hidden="true" key={n} style={{ top: yPercent(n) }}>
            <span>{n}</span>
          </div>
        ))}
        <div className="axis" aria-hidden="true">Week</div>
        <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="area" x2="0" y2="1">
              <stop stopColor="currentColor" stopOpacity=".32" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".01" />
            </linearGradient>
          </defs>
          <g className="plot">
            <polygon points={`0,${height} ${line} ${width},${height}`} fill="url(#area)" />
            <polyline
              points={line}
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        </svg>
        <ol>
          {points.map(([x], i) => (
            <li
              key={x}
              style={{
                left: (x / width) * 100 + '%',
                '--point': yPercent(minutes[i]),
                '--wait': i * 60 + 150 + 'ms',
              }}
            >
              <span className="week">
                <span className="sr">Week </span>{i + 1}
              </span>
              <b><span>{minutes[i]}</span></b>
            </li>
          ))}
        </ol>
        <figcaption>
          <span className="sr">Change in search time </span><span>−63%</span>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" aria-hidden="true">
            <path pathLength="1" d="M4 6Q83 3 86 93M66 73L86 94L97 71" />
          </svg>
        </figcaption>
      </figure>
    </div>
  )
}

const plans = [
  ['Free', '0', '', '3 notebooks'],
  ['Pro', '9', 'a month', 'Unlimited'],
  ['Teams', '15', <>a user <br />a month</>, 'Admin and audit'],
]
function Pricing() {
  return (
    <div className="content">
      <h2>Pricing</h2>
      <div className="cards">
        {plans.map(([plan, price, unit, offer]) => (
          <div className="card build" key={plan}>
            <h3>{plan}</h3>
            <div className="rate">
              <div className="price">
                <small>AUD</small> {price}
              </div>
              {unit && <p>{unit}</p>}
            </div>
            <div className="offer">
              <Icon name="check" />
              {offer}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function Launch() {
  return (
    <div className="content">
      <h2>
        Launch <em>plan.</em>
      </h2>
      <ol className="timeline">
        {dates.map(([name, date]) => (
          <li className="build" key={name}>
            <span>{name}</span>
            <strong>{name === 'Public launch' ? <Circle wide>{date}</Circle> : date}</strong>
          </li>
        ))}
      </ol>
      <p className="build">
        <span className="eyebrow">Goal</span>
        <b>
          <Underline>250,000</Underline>
        </b>
        <span>sign-ups by 30 June.</span>
      </p>
    </div>
  )
}

function Close() {
  return (
    <div className="content">
      <div className="eyebrow">Lumen Notes 3</div>
      <h2>
        Think on paper.
        <br />
        <em>Find it anywhere.</em>
      </h2>
      <a href="mailto:launch@lumen.example">
        <Underline>launch@lumen.example</Underline> <Icon name="next" />
      </a>
      <Plane closing />
    </div>
  )
}

export const slides = [
  [
    'cover',
    'Lumen Notes 3',
    Cover,
    'Open the 9 March 2027 launch briefing with “Think on paper.” Introduce Lumen Notes 3.',
  ],
  [
    'problem',
    'The problem',
    Problem,
    'Pause on the 5.2 hours teams lose each week hunting for notes. Then point out that 61% of meeting notes are never read again.',
  ],
  [
    'product',
    'What it is',
    Product,
    'Point to the handwritten launch plan. Explain how Lumen Notes 3 turns handwriting on any tablet into linked, searchable notes.',
  ],
  [
    'features',
    'Three features',
    Features,
    'Introduce ink to text in 41 languages, then the links that find themselves. Shared pages sync in under 200 ms.',
  ],
  [
    'process',
    'How it works',
    Process,
    'Follow “9 March” from handwriting to text and then to a link. You write. Lumen reads it, links it and shares it.',
  ],
  [
    'proof',
    'Pilot findings',
    Proof,
    'Set the context with 340 people over 12 weeks. Search time fell 63%. The share of notes reopened rose from 39% to 77%.',
  ],
  [
    'results',
    'Pilot results by week',
    Results,
    'Trace the weekly search minutes per person. Start at 312 in week one and finish at 115 in week twelve.',
  ],
  [
    'pricing',
    'Pricing',
    Pricing,
    'Free includes three notebooks. Pro is unlimited for AUD 9 a month. Teams includes admin and audit for AUD 15 a user a month.',
  ],
  [
    'launch',
    'Launch plan',
    Launch,
    'Walk through beta on 9 March, public launch on 20 April and Teams on 1 June. Emphasise the goal of 250,000 sign-ups by 30 June.',
  ],
  [
    'close',
    'Close',
    Close,
    'Close with “Think on paper. Find it anywhere.” Leave launch@lumen.example on screen for questions.',
  ],
]
