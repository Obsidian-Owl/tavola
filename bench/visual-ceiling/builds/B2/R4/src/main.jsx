import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './style.css'
import { Wing, Icon } from './Icons'
import Stack from './Stack'
import System from './System'
import Timeline from './Timeline'

const sections = [
  ['overview', 'Overview'],
  ['system', 'System'],
  ['timeline', 'Timeline'],
  ['cause', 'Root cause'],
  ['actions', 'Actions'],
]

function Header() {
  const [active, setActive] = useState('overview')
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const closeOutside = (event) => {
      if (!event.target.closest('header')) setOpen(false)
    }
    document.querySelector('#nav a').focus({ preventScroll: true })
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [open])
  useEffect(() => {
    const update = () => {
      const last = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
      // Follow the heading entering the main reading area below the sticky bar.
      const readingLine = Math.max(135, window.innerHeight * 0.32)
      const current = sections.filter(
        ([id]) => document.getElementById(id).getBoundingClientRect().top <= readingLine,
      )
      const causeVisible = document.getElementById('cause').getBoundingClientRect().top >= 70
      const atEnd = location.hash === '#cause' && causeVisible ? 'cause' : 'actions'
      setActive(last ? atEnd : current.at(-1)?.[0] || 'overview')
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('hashchange', update)
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('hashchange', update)
      window.removeEventListener('resize', update)
    }
  }, [])
  return (
    <header
      onKeyDown={(e) => {
        if (open && e.key === 'Escape') {
          setOpen(false)
          e.currentTarget.querySelector('.menu').focus({ preventScroll: true })
        }
      }}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
    >
      <div className="wrap bar">
        <a href="#overview" className="brand" onFocus={() => setOpen(false)} onClick={() => setOpen(false)}>
          <Wing size={36} />
          Kestrel Pay
        </a>
        <nav id="nav" aria-label="Report sections" className={open ? 'open' : ''}>
          {sections.map(([id, label]) => (
            <a
              href={'#' + id}
              key={id}
              onClick={() => setOpen(false)}
              aria-current={active === id ? 'location' : undefined}
            >
              {label}
            </a>
          ))}
        </nav>
        <button
          className="print"
          onFocus={() => setOpen(false)}
          onClick={() => {
            setOpen(false)
            window.print()
          }}
          aria-label="Print report"
        >
          <Icon name="print" size={17} />
          <span>Print report</span>
        </button>
        <button
          className="menu"
          aria-controls="nav"
          aria-label="Report sections"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <Icon name={open ? 'close' : 'menu'} size={23} />
        </button>
      </div>
    </header>
  )
}

const metrics = [
  [
    'timer',
    'Duration',
    <>
      47 <small>min</small>
    </>,
  ],
  ['card', 'Failed payments', '61,240'],
  ['pulse', 'Peak failure rate', '38%'],
  ['shop', 'Merchants affected', '4,912'],
  [
    'refund',
    'Refunds owed',
    <>
      <small>AUD</small> 0
    </>,
  ],
]

function Overview() {
  return (
    <section id="overview">
      <div className="hero">
        <div className="introduction">
          <div className="kicker">
            <span className="badge">
              <Icon name="alert" size={15} /> SEV-1
            </span>{' '}
            Incident review
          </div>
          <h1>Checkout outage</h1>
          <div className="meta">
            <span>
              <Icon name="calendar" size={18} />
              <time dateTime="2026-11-03">3 November 2026</time>
            </span>
            <span>
              <Icon name="clock" size={18} />
              47 minutes
            </span>
            <span>
              <Icon name="team" size={18} />
              Platform team
            </span>
          </div>
          <p>
            Card checkout failed from <strong>14:02 to 14:49 AEDT</strong>.{' '}
            <span className="peak-phrase">At the peak, <strong>38%</strong></span> of payment
            attempts failed. A config push cut the token service’s
            connection pool from <strong>200 to 20</strong>.
          </p>
        </div>
        <Stack />
      </div>
      <dl className="panel metrics" aria-label="Impact">
        {metrics.map(([icon, label, value]) => (
          <div className={icon} key={label}>
            <dt>
              <Icon name={icon} size={21} />
              {label}
            </dt>
            <dd>
              {value}
              {icon === 'refund' && <span>No double charges</span>}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

const actions = [
  ['Each service owns its pool key.', 'Platform', '20 November'],
  ['Config push checks per-service floors.', 'Platform', '1 December'],
  ['Alert on token service latency above 1 s.', 'Payments', '10 November'],
]

function Resolution() {
  return (
    <>
      <section id="cause" className="panel cause">
        <div>
          <h2>
            <Icon name="search" size={30} />
            Root cause
          </h2>
          <p>
            Config change <strong>4471</strong> used one shared key to set the pool size for all
            services. The token service needs <strong>200 connections</strong>. No check compared
            the new value with each service’s floor.
          </p>
        </div>
        <figure className="code">
          <figcaption>
            Example of the fix <span>YAML</span>
          </figcaption>
          <pre>
            <code>
              <b>token-service</b>:{'\n  '}
              <b>pool</b>:{'\n    '}
              <b>size</b>: <em>200</em>
              {'\n    '}
              <b>floor</b>: <em>150</em>
            </code>
          </pre>
        </figure>
      </section>
      <section id="actions">
        <h2>What we change</h2>
        <div className="panel action-table">
          <table>
            <thead>
              <tr>
                <th>Action</th>
                <th>Owner</th>
                <th>Due date</th>
              </tr>
            </thead>
            <tbody>
              {actions.map(([action, owner, due], i) => (
                <tr key={action}>
                  <td>
                    <span className="number">0{i + 1}</span>
                    {action}
                  </td>
                  <td>{owner}</td>
                  <td>{due}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}

function App() {
  return (
    <>
      <Header />
      <main className="wrap">
        <Overview />
        <System />
        <Timeline />
        <Resolution />
      </main>
      <footer className="wrap">
        <div>
          <Wing size={26} />
          <p>
            Kestrel Pay · Platform team <span>For engineering and support leads</span>
          </p>
        </div>
        <a href="#overview">
          Back to top <Icon name="up" size={16} />
        </a>
      </footer>
    </>
  )
}

createRoot(document.getElementById('root')).render(<App />)
