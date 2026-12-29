import React, { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { Billing, Controls } from './Controls'
import Icon from './icons'
import { plans, defaults, calculate, comparisonData, size, money } from './pricing'
import mark from './mark.svg'
import starter from './art/starter.jpg'
import team from './art/team.jpg'
import business from './art/business.jpg'
import starterNight from './art/starter-night.jpg'
import teamNight from './art/team-night.jpg'
import businessNight from './art/business-night.jpg'
import './style.css'

const nightArt = { Starter: starterNight, Team: teamNight, Business: businessNight }
const dayArt = { Starter: starter, Team: team, Business: business }
const period = (yearly) => (yearly ? 'year' : 'month')
const scenarioLimit = 3
const phoneLayout = () => window.innerWidth <= 760
function watchSize(update) {
  window.addEventListener('resize', update)
  return () => window.removeEventListener('resize', update)
}
const scheme = window.matchMedia('(prefers-color-scheme: dark)')

function useTheme() {
  const [dark, setDark] = useState(scheme.matches)
  useEffect(() => {
    const change = (e) => setDark(e.matches)
    scheme.addEventListener('change', change)
    return () => scheme.removeEventListener('change', change)
  }, [])
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [dark])
  return [dark, setDark]
}

function ThemeSwitch({ dark, setDark }) {
  return (
    <button
      className="theme"
      aria-label={dark ? 'Use light mode' : 'Use dark mode'}
      onClick={() => setDark(!dark)}
    >
      <Icon name={dark ? 'sun' : 'moon'} size={21} />
    </button>
  )
}

function PlanCard({ quote, active, yearly, art }) {
  const { plan, total, issues } = quote
  const fails = issues.length > 0
  return (
    <article
      className={
        'plan ' + plan.name + (active ? ' recommended' : '') + (fails ? ' unavailable' : '')
      }
    >
      <img src={art[plan.name]} alt="" />
      <div className="details">
        <div className="plan-heading">
          <h2>{plan.name}</h2>
          {active && (
            <span className="badge">
              <Icon name="check" size={15} />
              Recommended
            </span>
          )}
        </div>
        {fails ? (
          <>
            <div className="ineligible">
              <Icon name="fail" size={19} />
              Not eligible
            </div>
            <p className="reason">
              {issues.map((issue) => (
                <span key={issue}>{issue}</span>
              ))}
            </p>
          </>
        ) : (
          <>
            <div className="price">
              {money(total)} <span>/ {period(yearly)}</span>
            </div>
            <p>
              {plan.seats} seats included · {size(plan.storage)}
            </p>
          </>
        )}
      </div>
    </article>
  )
}

function Charges({ best, yearly }) {
  return (
    <div className="charges">
      {best.monthly > 0 && (
        <div className="cost-bar" aria-hidden="true">
          {['base', 'extra', 'log'].map((kind) => {
            const cost = best.items.find((item) => item.kind === kind)?.cost ?? 0
            return (
              <span
                key={kind}
                className={kind}
                style={{ width: (cost / best.monthly) * 100 + '%' }}
              />
            )
          })}
        </div>
      )}
      {best.items.map((item) => (
        <div key={item.kind} className={'row charge ' + item.kind}>
          <span>{item.label}</span>
          <span>{money(item.cost)}</span>
        </div>
      ))}
      {yearly && (
        <div className="row annual">
          <span>Yearly · 2 months free</span>
          <span>{money(best.monthly)} × 10</span>
        </div>
      )}
    </div>
  )
}

function Recommendation({ best, quotes, yearly }) {
  const next = quotes
    .filter((q) => !q.issues.length && q !== best)
    .sort((a, b) => a.total - b.total)[0]
  const difference = next && next.total - best.total
  return (
    <p className="explanation">
      <Icon name="check" size={15} />
      {!next
        ? 'Only ' + best.plan.name + ' meets your needs.'
        : difference === 0
          ? 'Same price as ' + next.plan.name + ', with more seats and storage.'
          : money(difference) + ' less per ' + period(yearly) + ' than ' + next.plan.name + '.'}
    </p>
  )
}

function Breakdown({ best, quotes, yearly, saved, full, invalid, onSave, onCompare }) {
  const showCompare = full || saved
  return (
    <section className="breakdown">
      <div className="section-title">
        <h2>{yearly && best ? 'Monthly charges' : 'Cost breakdown'}</h2>
        {best && <span className="tier">{best.plan.name}</span>}
      </div>
      {best ? (
        <>
          <Charges best={best} yearly={yearly} />
          <Recommendation best={best} quotes={quotes} yearly={yearly} />
          <div className="row total" role="status" aria-atomic="true">
            <span>
              <span className="sr-only">{best.plan.name} </span>
              {yearly ? 'Yearly' : 'Monthly'} total
            </span>
            <div>
              <small>AUD</small>
              <strong key={best.total}>{money(best.total)}</strong>
            </div>
          </div>
        </>
      ) : (
        <div className="no-match" role="status">
          <h3>No plan fits this storage need</h3>
          <p>
            Business offers the most storage at 10 TB. Reduce storage to 10 TB or less to get a
            quote.
          </p>
        </div>
      )}
      <button
        className="primary"
        disabled={(!best || !!invalid) && !showCompare}
        onClick={showCompare ? onCompare : onSave}
        aria-haspopup={showCompare ? 'dialog' : undefined}
      >
        <Icon name={saved ? 'check' : full ? 'compare' : 'save'} />
        {saved
          ? 'Scenario ' + saved.id + ' saved · Compare'
          : full
            ? 'Compare scenarios'
            : 'Save scenario'}
      </button>
      {full && !saved && best && <p className="limit">Remove a scenario to save another.</p>}
    </section>
  )
}

const features = [
  ['Base price', (p) => money(p.base)],
  ['Seats included', (p) => p.seats],
  ['Extra seat', (p) => (p.extra ? money(p.extra) : 'Not allowed')],
  ['Storage', (p) => size(p.storage)],
  ['Support', (p) => p.support],
  ['Audit log per seat', (p) => (p.audit ? money(p.audit) : 'No')],
]
function Features({ best }) {
  return (
    <section className="features">
      <div className="section-title">
        <h2>Plan features</h2>
        <span>Monthly prices in AUD</span>
      </div>
      <table aria-label="Plan features">
        <thead>
          <tr>
            <th scope="col">Feature</th>
            {plans.map((plan) => (
              <th key={plan.name} scope="col" className={best?.plan === plan ? 'highlight' : ''}>
                {plan.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {features.map(([label, get]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {plans.map((plan) => (
                <td key={plan.name} className={best?.plan === plan ? 'highlight' : ''}>
                  {get(plan)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

function Comparison({ dialog, saved, remove, restore, load, art }) {
  const [removed, setRemoved] = useState(null)
  const closeButton = useRef(null)
  const { columns, mixed, highest, lowest } = comparisonData(saved)
  const close = () => dialog.current.close()
  const rows = [
    ['Seats', (s) => s.inputs.seats],
    ['Storage', (s) => size(s.inputs.storage)],
    ['Billing', (s) => (s.inputs.yearly ? 'Yearly' : 'Monthly')],
    ['Audit log', (s) => (s.inputs.audit ? 'On' : 'Off')],
  ]
  if (mixed) rows.push(['Bill (AUD)', (s) => money(s.total)])
  return (
    <dialog
      ref={dialog}
      aria-labelledby="compare-title"
      onClose={() => setRemoved(null)}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <div className="modal">
        <div className="section-title">
          <h2 id="compare-title">Compare scenarios</h2>
          <button ref={closeButton} className="icon" aria-label="Close comparison" onClick={close}>
            <Icon name="close" size={22} />
          </button>
        </div>
        {removed && (
          <div className="undo" role="status">
            Scenario {removed.id} removed
            <button
              onClick={() => {
                restore(removed)
                setRemoved(null)
                closeButton.current.focus()
              }}
            >
              Undo
            </button>
          </div>
        )}
        {saved.length === 0 && (
          <p>Save up to three scenarios in the planner to see them side by side.</p>
        )}
        {saved.length === 1 && (
          <p>Change your inputs and save another scenario to compare the two.</p>
        )}
        {saved.length > 0 && (
          <table aria-label="Saved scenarios" className={'columns-' + saved.length}>
            <thead>
              <tr>
                <th scope="col">Scenario</th>
                {columns.map(({ inputs }, i) => (
                  <th key={inputs.id} scope="col" className="scenario-id">
                    <span className="number">{inputs.id}</span>
                    <button
                      className="icon"
                      aria-label={'Remove scenario ' + inputs.id}
                      onClick={() => {
                        setRemoved(inputs)
                        remove(i)
                        closeButton.current.focus()
                      }}
                    >
                      <Icon name="trash" size={16} />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Plan</th>
                {columns.map((s) => (
                  <td key={s.inputs.id} className="scenario-plan">
                    <span>{s.plan.name}</span>
                    <img alt="" src={art[s.plan.name]} />
                  </td>
                ))}
              </tr>
              <tr className="comparison-total">
                <th scope="row">{mixed ? '12 months' : 'Total'} (AUD)</th>
                {columns.map((s) => (
                  <td key={s.inputs.id}>
                    <b>{money(s.comparable)}</b>
                    {!mixed && <small> / {period(s.inputs.yearly)}</small>}
                    {columns.length > 1 && highest > 0 && (
                      <div className="comparison-bar" aria-hidden="true">
                        <span style={{ width: (s.comparable / highest) * 100 + '%' }} />
                      </div>
                    )}
                  </td>
                ))}
              </tr>
              {columns.length > 1 && (
                <tr className="difference">
                  <th scope="row">Difference</th>
                  {columns.map((s) => (
                    <td key={s.inputs.id} className={s.comparable === lowest ? 'lowest' : ''}>
                      {s.comparable > lowest
                        ? '+' + money(s.comparable - lowest)
                        : highest === lowest
                          ? 'Equal'
                          : 'Lowest'}
                    </td>
                  ))}
                </tr>
              )}
              {rows.map(([label, get]) => {
                const varies = columns.some((s) => get(s) !== get(columns[0]))
                return (
                  <tr key={label} className={varies ? 'differs' : ''}>
                    <th scope="row">{label}</th>
                    {columns.map((s) => (
                      <td key={s.inputs.id}>{get(s)}</td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr>
                <td />
                {columns.map(({ inputs }) => (
                  <td key={inputs.id}>
                    <button
                      aria-label={'Load scenario ' + inputs.id}
                      onClick={() => {
                        load(inputs)
                        close()
                      }}
                    >
                      Load
                    </button>
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        )}
        <button className="primary" onClick={close}>
          Back to planner
        </button>
      </div>
    </dialog>
  )
}

const storageKey = 'cloudnest.planner.v1'
function readSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    if (Array.isArray(saved) && saved.every((s) => calculate(s).best))
      return saved.slice(0, scenarioLimit).sort((a, b) => a.id - b.id)
  } catch {
    /* Local storage is optional. */
  }
  return []
}
function HeaderIdentity({ plansRef, best, yearly }) {
  const [pastPrice, setPastPrice] = useState(false)
  useEffect(() => {
    if (!window.IntersectionObserver) return
    const target = plansRef.current.querySelector('.recommended .price') ?? plansRef.current
    const observer = new IntersectionObserver(
      ([entry]) => {
        setPastPrice(entry.boundingClientRect.top < 63)
      },
      { rootMargin: '-63px 0px 0px', threshold: [0, 1] },
    )
    observer.observe(target)
    return () => observer.disconnect()
  }, [plansRef, best?.plan])
  return (
    <>
      {pastPrice && (
        <a className="phone-quote" href="#billing" title="Go to billing">
          {best ? (
            <>
              <span>{best.plan.name} · AUD</span>
              <strong key={best.total}>
                {money(best.total)} <small>/ {period(yearly)}</small>
              </strong>
            </>
          ) : (
            'No plan fits'
          )}
        </a>
      )}
      <div className="brand">
        <img src={mark} alt="" />
        Cloudnest
      </div>
    </>
  )
}

function App() {
  const [dark, setDark] = useTheme()
  const compact = useSyncExternalStore(watchSize, phoneLayout)
  const [invalid, setInvalid] = useState(null)
  const art = dark ? nightArt : dayArt
  const [inputs, setInputs] = useState(defaults)
  const [unit, setUnit] = useState('GB')
  const [saved, setSaved] = useState(readSaved)
  const dialog = useRef(null)
  const plansRef = useRef(null)
  const currentScenario = saved.find((scenario) =>
    Object.keys(defaults).every((key) => scenario[key] === inputs[key]),
  )
  const { quotes, best } = calculate(inputs)
  const billing = <Billing yearly={inputs.yearly} onChange={(yearly) => update({ yearly })} />
  const compare = () => dialog.current.showModal()
  function update(changes) {
    setInputs((current) => ({ ...current, ...changes }))
  }
  function store(next) {
    setSaved(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      /* Keep the session copy. */
    }
  }
  function save() {
    if (invalid || !best || currentScenario || saved.length >= scenarioLimit) return
    const id = [1, 2, 3].find((n) => !saved.some((s) => s.id === n))
    store([...saved, { ...inputs, id }].sort((a, b) => a.id - b.id))
  }
  return (
    <>
      <header>
        <div className="wrap">
          <HeaderIdentity plansRef={plansRef} best={best} yearly={inputs.yearly} />
          <div className="actions">
            <button
              className="compare"
              onClick={compare}
              aria-haspopup="dialog"
              aria-label={'Compare scenarios, ' + saved.length + ' of 3 saved'}
            >
              <Icon name="compare" />
              <span>
                Compare<span className="long"> scenarios</span>
              </span>
              <span className="count" key={saved.length}>
                {saved.length}/3
              </span>
            </button>
            <ThemeSwitch dark={dark} setDark={setDark} />
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="heading">
          <h1>
            <span className="sr-only">Cloudnest </span>Plan planner
          </h1>
          <span className="currency">Prices in AUD</span>
          {!compact && billing}
        </div>
        <div className="plans" ref={plansRef}>
          {quotes.map((q) => (
            <PlanCard
              art={art}
              key={q.plan.name}
              quote={q}
              active={q === best}
              yearly={inputs.yearly}
            />
          ))}
        </div>
        <div className="workspace">
          <Controls
            inputs={inputs}
            update={update}
            unit={unit}
            setUnit={setUnit}
            invalid={invalid}
            setInvalid={setInvalid}
          >
            {compact && billing}
          </Controls>
          <Breakdown
            quotes={quotes}
            best={best}
            yearly={inputs.yearly}
            invalid={invalid}
            saved={currentScenario}
            full={saved.length === scenarioLimit}
            onSave={save}
            onCompare={compare}
          />
        </div>
        <Features best={best} />
      </main>
      <div className="sr-only" role="status">
        {currentScenario ? 'Scenario saved. ' + saved.length + ' of 3 saved.' : ''}
      </div>
      <Comparison
        art={art}
        dialog={dialog}
        saved={saved}
        restore={(scenario) => store([...saved, scenario].sort((a, b) => a.id - b.id))}
        remove={(i) => store(saved.filter((_, index) => i !== index))}
        load={({ id, ...values }) => {
          setUnit(values.storage >= 1000 ? 'TB' : 'GB')
          update(values)
          requestAnimationFrame(() => {
            const target = compact
              ? document.querySelector('.controls')
              : document.querySelector('.heading')
            target.scrollIntoView({ block: 'start' })
            document.querySelector('#seats').focus({ preventScroll: true })
          })
        }}
      />
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
