import React, { useEffect, useRef, useState } from 'react'
import { Icon } from './Icons'

const nodes = [
  ['Web app', 'The web app calls the API gateway.', 120, 224, 91, 58],
  ['API gateway', 'The gateway calls the checkout service.', 351, 224, 91, 175],
  ['Checkout service', 'Checkout calls the token and risk services.', 582, 224, 91, 294],
  [
    'Token service',
    'Pool size fell from 200 to 20. Latency reached 9 s at 14:23.',
    835,
    149,
    91,
    425,
  ],
  ['Risk service', 'Initially suspected, then ruled out at 14:23.', 835, 299, 259, 425],
  ['Vault database', 'The token service reads the vault database.', 1078, 149, 91, 547],
  ['Feature store', 'The risk service reads the feature store.', 1078, 299, 259, 547],
  [
    'Config service',
    'Config change 4471 set the pool size for all services with one key.',
    466.5,
    58,
    259,
    58,
  ],
]

const symbols = [
  'M5 4h22q3 0 3 3v18q0 3-3 3H5q-3 0-3-3V7q0-3 3-3ZM2 11h28M7 7.5h.1m4 0h.1M10 16l-4 3.5 4 3.5m12-7 4 3.5-4 3.5M17 15l-2 9',
  'M3 7h9v8H3zM20 3h9v8h-9zM20 21h9v8h-9zM12 11h4V7h4M16 11v14h4M8 19v6h4',
  'M3 5h4l4 16h14l4-12H8m5 17a1.7 1.7 0 1 0 0 .1M26 26a1.7 1.7 0 1 0 0 .1M13 15h11',
  'M16 2l12 7v14l-12 7-12-7V9ZM13 17a4.8 4.8 0 1 1 6 0v5h-6Z',
  'M16 2q6 4 12 5v8q-1 10-12 15Q5 25 4 15V7q6-1 12-5Zm-5 14 4 4 7-8',
  'M4 8a12 5 0 1 0 24 0 12 5 0 1 0-24 0v16a12 5 0 0 0 24 0V8M4 16a12 5 0 0 0 24 0',
  'M2 10l14-7 14 7-14 7ZM2 16l14 7 14-7M2 22l14 7 14-7',
  'M3 6h14m6 0h6M3 16h6m6 0h14M3 26h14m6 0h6M23 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm-8 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm8 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
]

const routes = {
  wide: [
    [
      'M207 224H260',
      'M438 224H491',
      'M669 224H680Q694 224 694 210V163Q694 149 708 149H744',
      'M669 224H680Q694 224 694 238V285Q694 299 708 299H744',
      'M922 149H987',
      'M922 299H987',
    ],
    [
      'M379 58H366Q351 58 351 73V171',
      'M554 58H567Q582 58 582 73V171',
      'M554 58H820Q835 58 835 73V96',
      'M554 58H704Q719 58 719 73V142a7 7 0 0 1 0 14V210Q719 224 733 224H821Q835 224 835 238V246',
    ],
  ],
  phone: [
    [
      'M91 98V131',
      'M91 215V250',
      'M91 334V381',
      'M91 334V345Q91 360 106 360H228Q243 360 243 375V381',
      'M91 465V503',
      'M259 465V503',
    ],
    [
      'M278 98V159Q278 175 262 175H165',
      'M278 98V278Q278 294 262 294H165',
      'M278 98V309Q278 325 262 325H191Q175 325 175 341V353a7 7 0 0 1 0 14V415Q175 425 165 425',
      'M278 98V381',
    ],
  ],
}

// Endpoints correspond to the request and config paths in both layouts.
const endpoints = [
  [[0, 1], [1, 2], [2, 3], [2, 4], [3, 5], [4, 6]],
  [[7, 1], [7, 2], [7, 3], [7, 4]],
]

function Routes({ phone, current }) {
  const variant = phone ? 'phone' : 'wide'
  const bridge = phone ? 'M175 353a7 7 0 0 1 0 14' : 'M719 142a7 7 0 0 1 0 14'
  const w = phone ? 350 : 1200,
    h = phone ? 610 : 388
  return (
    <svg className={variant} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        {['request', 'config'].map((kind) => (
          <marker
            key={kind}
            id={variant + kind}
            markerWidth="7"
            markerHeight="7"
            refX="5"
            refY="3.5"
            orient="auto"
          >
            <path className={kind} d="M0 0 6 3.5 0 7Z" />
          </marker>
        ))}
      </defs>
      {routes[variant].map((group, i) =>
        group.map((d, j) => (
          <g key={j} data-connected={current === null ? undefined : endpoints[i][j].includes(current)}>
            {i === 1 && j === (phone ? 2 : 3) && (
              <>
                <path d={bridge} fill="none" stroke="var(--panel)" strokeWidth="6" />
                <path d={bridge} fill="none" stroke="var(--blue)" strokeWidth={phone ? 1.5 : 1.9} />
              </>
            )}
            <path
              d={d}
              fill="none"
              strokeWidth={phone ? 1.5 : 1.9}
              className={i ? 'push' : 'call'}
              markerEnd={`url(#${variant + (i ? 'config' : 'request')})`}
            />
          </g>
        )),
      )}
    </svg>
  )
}

function Map() {
  const map = useRef(null)
  const [pinned, setPinned] = useState(null)
  const [preview, setPreview] = useState(null)
  const current = preview ?? pinned
  useEffect(() => {
    if (pinned === null) return
    const dismiss = (event) => {
      if (!map.current.contains(event.target)) setPinned(null)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [pinned])
  return (
    <>
      <div
        ref={map}
        className="map"
        onClick={(event) => {
          if (!event.target.closest('.node')) setPinned(null)
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setPinned(null)
            setPreview(null)
          }
        }}
      >
        <Routes current={current} />
        <Routes phone current={current} />
        {nodes.map(([label, detail, dx, dy, mx, my], i) => {
          return (
            <button
              key={label}
              type="button"
              className={`node ${i === 3 ? 'fault' : ''} ${i === 7 ? 'settings' : ''}`}
              style={{
                '--left': (dx / 1200) * 100 + '%',
                '--top': (dy / 388) * 100 + '%',
                '--small-left': (mx / 350) * 100 + '%',
                '--small-top': (my / 610) * 100 + '%',
              }}
              data-related={current === null ? undefined : endpoints.some((group) =>
                group.some((pair) => pair.includes(current) && pair.includes(i))
              )}
              aria-label={label}
              aria-description={detail}
              aria-controls="service-detail"
              aria-pressed={pinned === i}
              data-current={current === i}
              onPointerEnter={(e) => {
                if (e.pointerType !== 'touch') setPreview(i)
              }}
              onPointerLeave={(e) => {
                if (e.pointerType !== 'touch') setPreview(null)
              }}
              onFocus={(e) => {
                if (e.target.matches(':focus-visible')) setPreview(i)
              }}
              onBlur={() => setPreview(null)}
              onClick={() => {
                setPreview(null)
                setPinned(pinned === i ? null : i)
              }}
            >
              <svg
                width="32"
                height="32"
                viewBox="0 0 32 32"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d={symbols[i]} />
              </svg>
              {label}
              {i === 3 && (
                <span className="fault-mark">
                  <Icon name="alert" size={16} />
                </span>
              )}
            </button>
          )
        })}
      </div>
      <div id="service-detail" className="detail" data-fault={current === 3} aria-live="polite">
        {current === null ? (
          <span className="hint">
            <Icon name="pointer" size={18} /> Select a service to inspect its connections.
          </span>
        ) : current === 3 ? (
          <span className="tip token-tip" key={current}>
            <strong>Token service</strong>
            <span className="pool">
              Pool size <b>200 → 20</b> connections
              <span className="capacity" aria-hidden="true" />
            </span>
            <span>Latency <b>9 s</b> at 14:23</span>
          </span>
        ) : (
          <span className="tip" key={current}>
            <strong>{nodes[current][0]}</strong>{' '}
            {nodes[current][1]}
          </span>
        )}
      </div>
    </>
  )
}

export default function System() {
  return (
    <section id="system">
      <div className="section-head">
        <h2>System diagram</h2>
        <div className="legend">
          <span>
            <i className="line" />
            Request
          </span>
          <span>
            <i className="line dash" />
            Config push
          </span>
          <span>
            <i className="dot" />
            Failing service
          </span>
        </div>
      </div>
      <div className="panel diagram">
        <Map />
        <p className="sr-only">
          The web app calls the API gateway, which calls checkout. Checkout calls the token and risk
          services. The token service reads the vault database. Risk reads the feature store. The
          config service pushes to every service.
        </p>
      </div>
    </section>
  )
}
