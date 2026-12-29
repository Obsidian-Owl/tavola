import React, { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Icon } from './Icons'

const events = [
  [-2, 'Config change 4471 merged. One shared key sets the pool size for all services.'],
  [2, 'Token service restarts with a pool of 20. Errors start.'],
  [6, 'Alert fires. Checkout error rate is above 5%.', 'Alert'],
  [11, 'On-call engineer joins and suspects the risk service.'],
  [23, 'Risk service ruled out. Token service latency is 9 s.'],
  [31, 'Config change 4471 found in the deploy log.', 'Cause found'],
  [38, 'Revert pushed.', 'Revert'],
  [49, 'Error rate back under 0.1%. Incident closed.'],
].map(([minute, text, marker]) => ({ minute, text, marker }))

const readings = [0.1, 12, 31, 38, 36, 35, 33, 30, 9, 1.2, 0.1]
const peak = readings.indexOf(Math.max(...readings))
const time = (minute) => (minute < 0 ? '13:58' : '14:' + String(minute).padStart(2, '0'))

function EventList({ selected, select }) {
  const list = useRef(null)
  useEffect(() => {
    const el = list.current
    const pins = el.querySelectorAll('.pin')
    function draw() {
      const centres = Array.from(pins, (pin) => {
        const rect = pin.getBoundingClientRect()
        return rect.top + rect.height / 2
      })
      const distance = centres.at(-1) - centres[0]
      const edge = window.innerHeight * 0.92
      const progress = (edge - centres[0]) / distance
      el.style.setProperty('--length', distance + 'px')
      el.style.setProperty('--draw', Math.min(1, Math.max(0, progress)))
      pins.forEach((pin, i) => pin.toggleAttribute('data-reached', centres[i] <= edge))
    }
    draw()
    window.addEventListener('scroll', draw, { passive: true })
    window.addEventListener('resize', draw)
    const observer = new ResizeObserver(draw)
    observer.observe(el)
    return () => {
      window.removeEventListener('scroll', draw)
      window.removeEventListener('resize', draw)
      observer.disconnect()
    }
  }, [])
  return (
    <ol className="events" ref={list}>
      {events.map((event) => (
        <li key={event.minute}>
          <button
            type="button"
            aria-pressed={selected === event}
            aria-controls="chart"
            onClick={() => select(event)}
          >
            <time>{time(event.minute)}</time>
            <span className="pin" />
            <span>{event.text}</span>
          </button>
        </li>
      ))}
    </ol>
  )
}

// A guide intersects the straight segment, without inventing a sampled value.
function intersection(minute) {
  const index = Math.floor(minute / 5)
  const fraction = minute / 5 - index
  return readings[index] * (1 - fraction) + readings[index + 1] * fraction
}

function Chart({ selected, select }) {
  const [measured, setWidth] = useState(550)
  const [printing, setPrinting] = useState(false)
  const width = printing ? 348 : measured
  const [hover, setHover] = useState(null)
  const [preview, setPreview] = useState(null)
  const frame = useRef(null)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(frame.current)
    // Browser print previews can capture the chart before ResizeObserver fires.
    const prepare = () => flushSync(() => setPrinting(true))
    const restore = () => setPrinting(false)
    window.addEventListener('beforeprint', prepare)
    window.addEventListener('afterprint', restore)
    return () => {
      observer.disconnect()
      window.removeEventListener('beforeprint', prepare)
      window.removeEventListener('afterprint', restore)
    }
  }, [])
  const compact = width < 425
  const height = compact ? 278 : 320
  const bottom = height - 33
  const left = compact ? 36 : 40,
    right = width - (compact ? 18 : 22)
  const x = (minute) => left + ((minute + 2) * (right - left)) / 52
  const y = (value) => bottom - (value * (bottom - 66)) / 40
  const line = readings.map((r, i) => (i ? 'L' : 'M') + x(i * 5) + ' ' + y(r)).join(' ')
  const focus = selected || preview
  const ticks = [0, 10, 20, 30, 40, 50]
  const reading = hover ?? peak
  const eventIndex = events.indexOf(selected)
  // Split any shortfall in space between the two later flags.
  const flagGap = compact ? 80 : 90
  const shift = Math.max(0, (flagGap - (x(38) - x(31))) / 2)
  const flagX = (minute) => x(minute) + (minute === 31 ? -shift : minute === 38 ? shift : 0)
  const guidePath = (event) => event.marker
    ? `M${flagX(event.minute)} 40V44L${x(event.minute)} 54V${bottom}`
    : `M${x(event.minute)} ${event.minute < 0 ? 36 : 55}V${bottom}`
  const eventY = focus && (focus.minute < 0 ? 36 : y(intersection(focus.minute)))
  // Keep a nearby reading accessible. Leave the halo at the exact intersection.
  const crowded = focus && readings.some((value, i) =>
    Math.hypot(x(i * 5) - x(focus.minute), y(value) - eventY) < 16
  )
  const diamondY = crowded ? eventY - 24 : eventY
  const readingY = y(readings[reading])
  return (
    <figure className="panel chart" id="chart" aria-label="Error rate by minute">
      <div className="chart-heading">
        <div>
          <h3>Error rate by minute</h3>
          <div className="window-key">
            <i /> Incident window <span>14:02 – 14:49 AEDT</span>
          </div>
        </div>
        <div className="reading" role={hover === null ? undefined : 'tooltip'}>
          <strong>{readings[reading]}%</strong>
          {hover === null ? 'Peak ' + time(peak * 5) : time(hover * 5) + ' AEDT'}
        </div>
      </div>
      <div
        className="plot"
        ref={frame}
        style={{ height }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setHover(null)
            setPreview(null)
          }
        }}
      >
        <svg width="100%" height={height} aria-hidden="true">
          <defs>
            <linearGradient id="area" x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="var(--signal)" stopOpacity=".23" />
              <stop offset="1" stopColor="var(--signal)" stopOpacity=".02" />
            </linearGradient>
          </defs>
          <rect x={x(2)} y={55} width={x(49) - x(2)} height={bottom - 55} fill="var(--shade)" />
          <path d={`M${x(2)} 55V${bottom}M${x(49)} 55V${bottom}`} stroke="var(--pink)" />
          {[0, 10, 20, 30, 40].map((t) => (
            <g key={t}>
              {(hover === null || Math.abs(y(t) - readingY) > 18) && (
                <text x={left - 8} y={y(t) + 4} textAnchor="end">
                  {t}%
                </text>
              )}
              <path
                d={`M${left} ${y(t)}H${right}`}
                stroke="var(--border)"
                strokeDasharray={t ? '3 3' : 'none'}
              />
            </g>
          ))}
          {ticks.map((t) => (
            <text
              key={t}
              x={x(t)}
              y={bottom + 23}
              textAnchor="middle"
              className={hover !== null && t === hover * 5 ? 'active-tick' : undefined}
            >
              {time(t)}
            </text>
          ))}
          <path d={line + ` L${right} ${bottom} H${x(0)}Z`} fill="url(#area)" />
          {events
            .filter((e) => e.marker)
            .map((e) => (
              <path
                key={e.minute}
                d={guidePath(e)}
                fill="none"
                stroke="var(--blue)"
                strokeWidth={e === preview ? 2 : 1}
                opacity={e === preview ? 1 : 0.85}
                strokeDasharray="4 4"
              />
            ))}
          <path
            d={line}
            fill="none"
            stroke="var(--signal)"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {focus && (
            <g key={focus.minute} className="guide">
              <path
                d={guidePath(focus)}
                fill="none"
                stroke="var(--blue)"
                strokeWidth="2"
              />
              <circle cx={x(focus.minute)} cy={eventY} r="15" fill="var(--blue)" opacity=".18" />
              <path
                transform={`translate(${x(focus.minute)} ${diamondY})`}
                d="M0 -9L9 0 0 9 -9 0Z"
                fill="var(--blue)"
                stroke="var(--panel)"
                strokeWidth="2"
              />
            </g>
          )}
          {hover !== null && (
            <g transform={`translate(0 ${readingY})`}>
              <path
                d={`M${left} 0H${x(hover * 5)}V${bottom - readingY}`}
                fill="none"
                stroke="var(--red)"
                strokeDasharray="3 3"
              />
              <rect y="-10" width={left - 2} height="20" rx="4" fill="var(--red)" />
              <text className="rate-label" x={(left - 2) / 2} y="4" textAnchor="middle">
                {readings[hover]}%
              </text>
              {!ticks.includes(hover * 5) && (
                <g transform={`translate(${x(hover * 5)} ${bottom - readingY})`}>
                  <path d="M0 2l-5 6h10Z" fill="var(--red)" />
                </g>
              )}
            </g>
          )}
        </svg>
        {events
          .filter((e) => e.marker)
          .map((e) => (
            <button
              key={e.minute}
              type="button"
              className={`marker flag-${e.minute}`}
              style={{ left: flagX(e.minute) }}
              aria-label={time(e.minute) + ' ' + e.marker}
              aria-pressed={selected === e}
              onPointerEnter={(event) => {
                if (event.pointerType !== 'touch') setPreview(e)
              }}
              onPointerLeave={() => setPreview(null)}
              onFocus={() => setPreview(e)}
              onBlur={() => setPreview(null)}
              onClick={() => {
                setPreview(null)
                select(e)
              }}
            >
              {e.marker}
              <time>{time(e.minute)}</time>
            </button>
          ))}
        {readings.map((r, i) => (
          <button
            key={i}
            type="button"
            className="point"
            data-minute={i * 5}
            style={{ left: x(i * 5), top: y(r), width: Math.min(44, x(5) - x(0)) }}
            aria-label={time(i * 5) + ' AEDT, ' + r + '% error rate'}
            data-on={hover === i}
            data-peak={i === peak}
            onPointerEnter={(e) => {
              if (e.pointerType !== 'touch') setHover(i)
            }}
            onPointerLeave={() => setHover(null)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            onClick={() => setHover(i)}
          />
        ))}
      </div>
      <figcaption>
        <div className="event-detail" aria-live="polite">
          {focus ? (
            <>
              <i className="event-symbol" />
              <time>{time(focus.minute)}</time>
              <span>
                {focus.text}
                {focus.minute < 0 && <span className="before-data"> First reading at 14:00.</span>}
              </span>
            </>
          ) : (
            <>
              <Icon name="pulse" size={18} />
              Select a timeline event to highlight it on the chart.
            </>
          )}
        </div>
        <div className="compare">
          <button
            type="button"
            disabled={!selected || eventIndex === 0}
            onClick={() => select(events[eventIndex - 1])}
          >
            <Icon name="up" size={15} />
            Previous
          </button>
          <a href="#timeline">Timeline</a>
          <button
            type="button"
            disabled={eventIndex === events.length - 1}
            onClick={() => select(events[eventIndex + 1])}
          >
            Next
            <Icon name="up" size={15} />
          </button>
        </div>
      </figcaption>
    </figure>
  )
}

export default function Timeline() {
  const [selected, select] = useState(null)
  return (
    <section id="timeline">
      <div className="section-head">
        <h2>
          Timeline <span>AEDT</span>
        </h2>
        <a className="jump" href="#chart">
          Error rate ↓
        </a>
      </div>
      <p className="timeline-hint">Select an event to see its time on the chart.</p>
      <div className="chronology">
        <EventList
          selected={selected}
          select={(event) => {
            select(event)
            if (window.matchMedia('(max-width: 880px)').matches)
              document.getElementById('chart').scrollIntoView({ block: 'center' })
          }}
        />
        <Chart selected={selected} select={select} />
      </div>
    </section>
  )
}
