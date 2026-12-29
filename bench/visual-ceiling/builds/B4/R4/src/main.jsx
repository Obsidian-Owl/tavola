import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Icon, Sun } from './Art'
import { slides } from './Slides'
import './style.css'

const last = slides.length - 1
const number = (n) => String(n).padStart(2, '0')

function App() {
  const [index, setIndex] = useState(0)
  const [notes, setNotes] = useState(false)
  const [full, setFull] = useState(false)
  const start = useRef()
  const notesButton = useRef()
  const closeButton = useRef()
  const [id, title, Slide, script] = slides[index]
  const move = (delta) => setIndex((i) => Math.max(0, Math.min(last, i + delta)))
  const canExpand = document.fullscreenEnabled
  function fullscreen() {
    if (!canExpand) return
    if (document.fullscreenElement) document.exitFullscreen()
    else document.documentElement.requestFullscreen()
  }
  function dismiss() {
    setNotes(false)
    notesButton.current?.focus({ preventScroll: true })
  }
  useEffect(() => {
    function keys(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      switch (e.key) {
        case ' ':
          if (e.target.closest('button, a')) return
          move(1)
          break
        case 'ArrowRight':
        case 'PageDown':
          move(1)
          break
        case 'ArrowLeft':
        case 'PageUp':
          move(-1)
          break
        case 'Home':
          setIndex(0)
          break
        case 'End':
          setIndex(last)
          break
        case 'n':
        case 'N':
          if (e.repeat) break
          if (notes) dismiss()
          else setNotes(true)
          break
        case 'f':
        case 'F':
          if (!e.repeat) fullscreen()
          break
        case 'Escape':
          if (notes) dismiss()
          break
        default:
          return
      }
      e.preventDefault()
    }
    const onFull = () => setFull(!!document.fullscreenElement)
    document.addEventListener('keydown', keys)
    document.addEventListener('fullscreenchange', onFull)
    return () => {
      document.removeEventListener('keydown', keys)
      document.removeEventListener('fullscreenchange', onFull)
    }
  }, [notes])
  useEffect(() => {
    if (notes) closeButton.current?.focus({ preventScroll: true })
  }, [notes])
  function swipe(e) {
    if (!start.current) return
    const dx = e.changedTouches[0].clientX - start.current.clientX
    const dy = e.changedTouches[0].clientY - start.current.clientY
    if (Math.abs(dx) > 48 && Math.abs(dx) > 1.4 * Math.abs(dy)) move(dx < 0 ? 1 : -1)
    start.current = null
  }

  return (
    <main
      className={'deck ' + id}
      aria-label="Lumen Notes 3 launch briefing"
      onTouchStart={(e) => (start.current = e.touches.length === 1 ? e.touches[0] : null)}
      onTouchEnd={swipe}
    >
      <div className="frame" data-presenting={notes}>
        <header>
          <div className="brand">
            <Sun />
            Lumen
          </div>
          <div className="utilities">
            <button
              ref={notesButton}
              aria-label="Presenter notes"
              title="Presenter notes (N)"
              aria-expanded={notes}
              onClick={() => setNotes(!notes)}
            >
              <Icon name="notes" />
            </button>
            {canExpand && (
              <button
                aria-label={full ? 'Exit full screen' : 'Full screen'}
                title="Full screen (F)"
                onClick={fullscreen}
              >
                <Icon name={full ? 'restore' : 'full'} />
              </button>
            )}
          </div>
        </header>
        <div className="stage">
          <section className="slide" key={id} aria-label={title} aria-roledescription="slide">
            <Slide />
          </section>
        </div>
        <nav aria-label="Slide navigation">
          <button
            aria-label="Previous slide"
            title="Previous slide (←)"
            disabled={!index}
            onClick={() => move(-1)}
          >
            <Icon name="back" />
          </button>
          <button
            aria-label="Next slide"
            title="Next slide (→)"
            disabled={index === last}
            onClick={() => move(1)}
          >
            <Icon name="next" />
          </button>
          <div className="progress" aria-hidden="true">
            {number(index + 1)}
            <div>
              <span style={{ transform: `scaleX(${(index + 1) / slides.length})` }} />
            </div>
            <span>{number(slides.length)}</span>
          </div>
          <span className="sr" aria-live="polite" aria-atomic="true">
            Slide {index + 1} of {slides.length}. {title}
          </span>
        </nav>
        {notes && (
          <aside aria-label="Presenter notes">
            <button ref={closeButton} onClick={dismiss} aria-label="Close notes">
              <Icon name="close" />
            </button>
            <div className="eyebrow">Presenter notes</div>
            <div aria-live="polite">
              <h3>
                {number(index + 1)} / {title}
              </h3>
              <p>{script}</p>
            </div>
          </aside>
        )}
      </div>
    </main>
  )
}

createRoot(document.getElementById('root')).render(<App />)
