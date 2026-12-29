import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Mark, Icon, Garden } from './Art'
import { Chapters, Contacts, CopyLink, FAQ, Index, contents, questions } from './sections'
import './style.css'

function Brand({current}) {
  const section = contents.find(item => item.id === current && current !== 'welcome')
  const title = section ? section.short || section.title : 'Field Studio'
  return <a className="brand" href="#welcome" aria-label={title + ' · Back to top'}>
    <Mark/>{title}
  </a>
}

function Cover() {
  return <header className="cover" aria-label="Handbook for new staff">
    <div className="cover-type">
      <h1>Field Studio <br/>handbook</h1>
      <div className="edition">
        <span>Version 4</span>
        <time dateTime="2027-02-01">1 February 2027</time>
        <span className="audience">For new staff</span>
      </div>
    </div>
    <Garden />
  </header>
}

function useSection() {
  const [current, setCurrent] = useState('welcome')
  useEffect(() => {
    const sections = [...document.querySelectorAll('[data-section]')]
    const faq = document.getElementById('faq')
    let choseContacts = false
    let destination
    let settle
    const update = () => {
      const atEnd = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2
      const top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)
      // Keep the destination selected while smooth scrolling passes other chapters.
      if (destination) {
        clearTimeout(settle)
        const distance = destination.getBoundingClientRect().top - top
        if (Math.abs(distance) > 1 && !(atEnd && distance > 0)) {
          setCurrent(destination.id)
          settle = setTimeout(() => {
            destination = null
            update()
          }, 150)
          return
        }
        destination = null
      }
      // Two destinations can share the last screen. Honour the last one used there.
      if (atEnd) {
        const fullFAQ = faq.getBoundingClientRect().top >= top - 1
        setCurrent(fullFAQ && !choseContacts ? 'faq' : 'contacts')
        return
      }
      choseContacts = false
      const active = sections.findLast(s => s.getBoundingClientRect().top <= Math.min(innerHeight * 0.27, 220))
      setCurrent(active?.id || 'welcome')
    }
    const followLink = (hash) => {
      destination = sections.find(section => '#' + section.id === hash)
      choseContacts = destination?.id === 'contacts'
      update()
    }
    const onHashChange = () => followLink(location.hash)
    const onClick = event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = event.target.closest('a[href^="#"]')
      // Clicking the same fragment again does not fire hashchange.
      if (link && link.hash === location.hash) followLink(link.hash)
      if (event.target.closest('#faq button, #contacts button, .person')) {
        const id = event.target.closest('section').id
        choseContacts = id === 'contacts'
        setCurrent(id)
      }
    }
    document.fonts.ready.then(() => {
      const initial = document.getElementById(location.hash.slice(1))
      if (initial) initial.scrollIntoView({ behavior: 'instant' })
      onHashChange()
    })
    window.addEventListener('scroll', update, {passive:true})
    window.addEventListener('resize', update)
    window.addEventListener('hashchange', onHashChange)
    document.addEventListener('click', onClick, true)
    const observer = new ResizeObserver(update)
    observer.observe(faq)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      window.removeEventListener('hashchange', onHashChange)
      document.removeEventListener('click', onClick, true)
      clearTimeout(settle)
      observer.disconnect()
    }
  }, [])
  return current
}

function Contents({current, close}) {
  return <nav aria-label="Contents">
    <h2 className="mono">Contents</h2>
    {contents.map(({id, number, icon, title, short, tint}) =>
      <a href={'#' + id} key={id} className={tint || id} aria-current={current === id ? 'location' : undefined} onClick={close}>
        {number ? <span className="mono">{number}</span> : <Icon name={icon} size={18}/>}
        {short || title}
      </a>
    )}
  </nav>
}

function useTheme() {
  const [systemDark, setSystemDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches)
  useEffect(() => {
    const preference = matchMedia('(prefers-color-scheme: dark)')
    const update = () => setSystemDark(preference.matches)
    preference.addEventListener('change', update)
    return () => preference.removeEventListener('change', update)
  }, [])
  const [mode, setMode] = useState(() => {
    try { return localStorage.getItem('field-theme') } catch { return null }
  })
  useEffect(() => {
    if (mode) document.documentElement.dataset.theme = mode
    try { if (mode) localStorage.setItem('field-theme', mode) } catch {}
  }, [mode])
  const dark = mode ? mode === 'dark' : systemDark
  return {dark, toggle: () => setMode(dark ? 'light' : 'dark')}
}

function Theme({dark, toggle}) {
  return <button className="theme" role="switch" aria-label="Dark mode" aria-checked={dark} onClick={toggle}>
    <Icon name="moon" size={18}/> Dark mode <span className="toggle"/>
  </button>
}

function searchIndex() {
  return contents.map(item => {
    const section = document.getElementById(item.id)
    const lines = [...section.querySelectorAll('p, tr, li, .callout, .person, .edition > :not(.audience)')]
      .map(el => el.innerText.replace(/\s+/g,' '))
    if (item.id === 'welcome') lines.unshift('Field Studio handbook for new staff')
    if (item.id === 'faq') return {...item, lines:questions.map(pair => pair.join(' '))}
    return {...item, lines}
  })
}

function searchPattern(input) {
  const term = input.trim()
  if (!term) return null
  const literal = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/['’]/g, "['’]")
    .replace(/(\d),?(?=\d{3}\b)/g, '$1,?')
  return new RegExp(literal, 'i')
}

function Highlight({text, term}) {
  const match = term?.exec(text)
  if (!match) return text
  const start = match.index
  const end = start + match[0].length
  return <>{text.slice(0, start)}<mark>{text.slice(start, end)}</mark>{text.slice(end)}</>
}

function Search({close, setExpanded}) {
  const [items] = useState(searchIndex)
  const dialogResults = useRef(null)
  const [input, setInput] = useState('')
  const [cursor, setCursor] = useState(0)
  const term = searchPattern(input)
  const chapter = /^(?:section\s*)?0?([1-8])$/i.exec(input.trim())
  const numbered = chapter && items.find(item => Number(item.number) === Number(chapter[1]))
  const matches = items.flatMap(item => {
    if (!term) return [{...item, line: -1}]
    const hits = item.lines.flatMap((text, line) => term.test(text) ? [{...item, line}] : [])
    if (hits.length) return hits
    const heading = [item.title, item.short].some(str => str && term.test(str))
    return heading ? [{...item, line: -1}] : []
  })
  if (numbered) matches.unshift({...numbered, line: -1})
  function updateQuery(event) {
    setInput(event.target.value)
    setCursor(0)
    dialogResults.current.scrollTop = 0
  }
  function move(event) {
    if (!matches.length) return
    if (event.key === 'Enter') document.getElementById('hit-'+cursor)?.click()
    if (!['ArrowDown','ArrowUp'].includes(event.key)) return
    event.preventDefault()
    const next = (cursor + (event.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length
    setCursor(next)
    document.getElementById('hit-'+next).scrollIntoView({block:'nearest'})
  }
  return <>
    <div className="search-line">
      <Icon name="search" size={23}/>
      <input type="search" aria-label="Search handbook" placeholder="Search handbook"
        role="combobox" aria-autocomplete="list" aria-controls="matches" aria-expanded={matches.length > 0}
        aria-activedescendant={matches.length ? 'hit-'+cursor : undefined}
        value={input} onChange={updateQuery} onKeyDown={move}/>
      <button aria-label="Close search" onClick={close}><Icon name="close"/></button>
    </div>
    <div id="matches" className="results" ref={dialogResults} role="listbox" aria-label="Handbook matches">
      {matches.map(({id,title,icon,number,lines,line,tint}, i) =>
        <a key={id + ':' + line} id={'hit-'+i} href={'#'+id} role="option" aria-selected={cursor === i} tabIndex={-1}
          onPointerMove={() => setCursor(i)} onFocus={() => setCursor(i)}
          onClick={() => {
            if (term && id === 'faq' && line >= 0) {
              setExpanded(open => open.includes(line) ? open : [...open, line])
            }
            close()
          }}>
          {number ? <span className={'mono '+tint}>{number}</span> : <Icon name={icon}/>}
          <div><Highlight text={title} term={term}/>
            {line >= 0 && <small><Highlight text={lines[line]} term={term}/></small>}
          </div>
          <Icon name="arrow" size={16}/>
        </a>)}
    </div>
    {!matches.length && <p role="status">No results for “{input}”</p>}
  </>
}

function App() {
  const current = useSection()
  const theme = useTheme()
  const [panel, setPanel] = useState(null)
  const [expanded, setExpanded] = useState([])
  const dialog = useRef(null)
  const close = () => dialog.current.close()
  const openSearch = () => setPanel('search')
  useEffect(() => {
    if (panel && !dialog.current.open) dialog.current.showModal()
    if (panel === 'search') dialog.current.querySelector('input').focus()
  }, [panel])
  useEffect(() => {
    function shortcut(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        openSearch()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])
  return <>
    <aside className="rail">
      <Brand/>
      <button className="search" onClick={openSearch}>
        <Icon name="search" size={18}/>Search handbook<kbd>{/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}</kbd>
      </button>
      <Contents current={current}/>
      <Theme {...theme}/>
    </aside>
    <div className="mobile">
      <Brand current={current}/>
      <button aria-label="Search handbook" onClick={openSearch}><Icon name="search" size={22}/></button>
      <button aria-label="Open menu" onClick={() => setPanel('menu')}><Icon name="menu" size={24}/></button>
    </div>
    <main>
      <section id="welcome" tabIndex="-1" data-section="">
        <Cover/>
        <div className="intro wrap">
          <div className="heading"><h2>Welcome</h2><CopyLink id="welcome"/></div>
          <p>Field Studio is a design studio of 64 people in Hobart and Auckland. <span>This handbook covers how we work. <a href="#how-we-work">Read sections 1 to 3</a> in your first week.</span></p>
          <Index/>
        </div>
      </section>
      <div className="wrap"><Chapters/></div>
      <div className="wrap closing">
        <FAQ expanded={expanded} setExpanded={setExpanded}/>
        <Contacts/>
        <footer><Brand/><a href="#welcome">Back to top <Icon name="up" size={18}/></a></footer>
      </div>
    </main>
    <dialog ref={dialog} className={panel || ''} aria-label={panel === 'menu' ? 'Menu' : 'Search handbook'}
      onClose={() => setPanel(null)} onClick={e => {
        if (e.target !== dialog.current) return
        const box = dialog.current.getBoundingClientRect()
        if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) close()
      }}>
      {panel === 'menu' && <>
        <button className="dismiss" aria-label="Close menu" onClick={close}><Icon name="close" size={24}/></button>
        <Contents current={current} close={close}/><Theme {...theme}/>
      </>}
      {panel === 'search' && <Search close={close} setExpanded={setExpanded}/>}
    </dialog>
  </>
}

createRoot(document.getElementById('root')).render(<App/>)
