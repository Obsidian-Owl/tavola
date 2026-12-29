import React, { useState } from 'react'
import Icon from './icons'
import { defaults, plans, money, size } from './pricing'

export function Billing({ yearly, onChange }) {
  return (
    <div id="billing" className="billing" role="group" aria-label="Billing">
      <button aria-pressed={!yearly} onClick={() => onChange(false)}>
        Monthly
      </button>
      <button aria-pressed={yearly} onClick={() => onChange(true)}>
        Yearly <span>2 months free</span>
      </button>
    </div>
  )
}

// Keep partial entries editable while quoting every valid change.
function NumberField({ id, label, value, min, max, step, onChange, invalid, setInvalid }) {
  const [draft, setDraft] = useState(null)
  function finish() {
    setDraft(null)
    setInvalid(null)
  }
  return (
    <input
      type="number"
      inputMode={step === 1 ? 'numeric' : 'decimal'}
      aria-label={label}
      aria-invalid={invalid === id}
      aria-describedby={invalid === id ? id + '-error' : undefined}
      required
      min={min}
      max={max}
      step={step}
      value={draft ?? value}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        setDraft(e.target.value)
        const valid = e.target.validity.valid && Number.isFinite(e.target.valueAsNumber)
        setInvalid(valid ? null : id)
        if (valid) onChange(e.target.valueAsNumber)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && invalid === id) e.currentTarget.select()
        else if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur()
      }}
      onBlur={finish}
    />
  )
}

function Slider({ id, value, min, max, onChange, text, ticks, format = String }) {
  const percent = (n) => ((n - min) / (max - min)) * 100 + '%'
  return (
    <div className="slider" style={{ '--fill': percent(value) }}>
      <input
        type="range"
        id={id}
        min={min}
        max={max}
        value={value}
        aria-valuetext={text}
        onChange={(e) => onChange(e.target.valueAsNumber)}
      />
      <div className="readout" aria-hidden="true">
        <span>{text}</span>
      </div>
      <div className="limits">
        {ticks.map((n) => (
          <button
            key={n}
            style={{ left: percent(n) }}
            onClick={() => onChange(n)}
            aria-label={'Set ' + id + ' to ' + format(n)}
          >
            {format(n)}
          </button>
        ))}
      </div>
    </div>
  )
}

// A quarter of the track covers each interval so small quotas remain easy to set.
const marks = [10, 500, 1000, 10000, 20000]
function position(gb) {
  const i = marks.findIndex((n) => gb <= n)
  return i === 0 ? 0 : (i - 1 + (gb - marks[i - 1]) / (marks[i] - marks[i - 1])) * 100
}
function capacity(x) {
  const i = Math.min(3, Math.floor(x / 100))
  // Keep every arrow-key step distinct when the field updates the thumb.
  return marks[i] + Math.round(((x - i * 100) * (marks[i + 1] - marks[i])) / 100)
}

export function Controls({ inputs, update, unit, setUnit, invalid, setInvalid, children }) {
  const { seats, storage, audit } = inputs
  const factor = unit === 'TB' ? 1000 : 1
  function setSeats(n) {
    update({ seats: Math.round(n) })
  }
  function setStorage(gb) {
    setUnit(gb >= 1000 ? 'TB' : 'GB')
    update({ storage: gb })
  }
  return (
    <section className="controls">
      <div className="section-title">
        <h2>Your needs</h2>
        <button
          className="reset"
          onClick={() => {
            setUnit('GB')
            update(defaults)
          }}
        >
          <Icon name="reset" size={15} />
          Reset
        </button>
      </div>
      {children}
      <div className="control">
        <div className="row">
          <label htmlFor="seats">
            <Icon name="seats" size={20} />
            Seats
          </label>
          <div className="field">
            <button
              aria-label="Decrease seats"
              disabled={seats === 1}
              onClick={() => setSeats(seats - 1)}
            >
              <Icon name="minus" size={16} />
            </button>
            <NumberField
              id="seats"
              invalid={invalid}
              setInvalid={setInvalid}
              label="Seat count"
              value={seats}
              min={1}
              max={200}
              step={1}
              onChange={setSeats}
            />
            <button
              aria-label="Increase seats"
              disabled={seats === 200}
              onClick={() => setSeats(seats + 1)}
            >
              <Icon name="plus" size={16} />
            </button>
          </div>
        </div>
        <Slider
          id="seats"
          value={seats}
          min={1}
          max={200}
          ticks={[1, 50, 100, 150, 200]}
          text={seats + (seats === 1 ? ' seat' : ' seats')}
          onChange={setSeats}
        />
        {invalid === 'seats' && (
          <p className="warning" role="alert" id="seats-error">
            Enter 1–200 whole seats. Using {seats}.
          </p>
        )}
      </div>
      <div className="control">
        <div className="row">
          <label htmlFor="storage">
            <Icon name="storage" size={20} />
            Storage
          </label>
          <div className="field storage-input">
            <NumberField
              id="storage"
              invalid={invalid}
              setInvalid={setInvalid}
              label={'Storage in ' + unit}
              value={storage / factor}
              min={10 / factor}
              max={20000 / factor}
              step={1 / factor}
              onChange={(value) => update({ storage: Math.round(value * factor) })}
            />
            <div className="unit">
              <select
                aria-label="Storage unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
              >
                <option>GB</option>
                <option>TB</option>
              </select>
              <Icon name="down" size={14} />
            </div>
          </div>
        </div>
        <Slider
          id="storage"
          value={Math.round(position(storage))}
          min={0}
          max={400}
          ticks={[0, 100, 200, 300, 400]}
          format={(x) => size(capacity(x))}
          text={size(storage)}
          onChange={(x) => setStorage(capacity(x))}
        />
        {invalid === 'storage' && (
          <p className="warning" role="alert" id="storage-error">
            Enter 10 GB to 20 TB in whole GB. Using {size(storage)}.
          </p>
        )}
        {storage > plans[2].storage && invalid !== 'storage' && (
          <p className="warning storage-limit">
            Above all plan limits
            <button onClick={() => setStorage(plans[2].storage)}>
              Use {size(plans[2].storage)}
            </button>
          </p>
        )}
      </div>
      <div className="row audit">
        <div>
          <label htmlFor="audit">
            <Icon name="audit" size={20} />
            Audit log <span>Business only</span>
          </label>
          <p>{money(plans[2].audit)} per seat / month</p>
        </div>
        <button
          role="switch"
          aria-checked={audit}
          id="audit"
          onClick={() => update({ audit: !audit })}
        />
      </div>
    </section>
  )
}
