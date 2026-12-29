import React, { useState } from 'react'
import { Drawing, Icon } from './Art'

export const chapters = [
  { id: 'how-we-work', title: 'How we work', art: 'work', tint: 'lilac' },
  { id: 'your-first-week', title: 'Your first week', art: 'week', tint: 'peach' },
  { id: 'tools', title: 'Tools', art: 'tools', tint: 'mint' },
  { id: 'time-off', title: 'Time off', art: 'off', tint: 'yellow' },
  { id: 'working-hours', title: 'Working hours', art: 'hours', tint: 'sky' },
  { id: 'expenses', title: 'Expenses', art: 'expenses', tint: 'pink' },
  { id: 'growth', title: 'Growth', art: 'growth', tint: 'lime' },
  { id: 'our-values', title: 'Our values', art: 'values', tint: 'orange' },
].map((chapter, index) => ({...chapter, number: String(index + 1).padStart(2, '0')}))

export const contents = [
  { id: 'welcome', title: 'Welcome', icon: 'home' },
  ...chapters,
  { id: 'faq', title: 'Frequently asked questions', short: 'FAQ', icon: 'faq' },
  { id: 'contacts', title: 'Contacts', icon: 'contacts' }
]

const schedule = [
  ['Monday', 'Laptop, accounts and a walk round the studio'],
  ['Tuesday', 'Meet your pod and your buddy'],
  ['Wednesday', 'Shadow a client call'],
  ['Thursday', 'Show and tell'],
  ['Friday', 'Lunch with the founders']
]

const tools = [
  ['Figma', 'Figma for design.', <>
    <path fill="#f24e1e" d="M12 0H8a4 4 0 0 0 0 8h4Z"/><path fill="#ff7262" d="M12 0h4a4 4 0 0 1 0 8h-4Z"/>
    <path fill="#a259ff" d="M12 8H8a4 4 0 0 0 0 8h4Z"/><circle cx="16" cy="12" r="4" fill="#1abcfe"/>
    <path fill="#0acf83" d="M12 16H8a4 4 0 1 0 4 4Z"/>
  </>],
  ['Linear', 'Linear for tasks.', <path fill="currentColor" d="M1 13 11 23A11.5 11.5 0 0 1 1 13M1 10l13 13 2.4-.8L1.8 7.6ZM2.7 6l15.4 15.4 1.8-1.5L4.2 4.2ZM5.5 3A11 11 0 0 1 21 18.5Z"/>],
  ['Slack', 'Slack for chat; keep client talk in client channels.', <>
    {['#36c5f0','#2eb67d','#ecb22e','#e01e5a'].map((color,i) => <g key={color} transform={`rotate(${90*i} 12 12)`} fill={color}>
      <rect x="1" y="6.5" width="10" height="4.5" rx="2.25"/><path d="M11 5.5H8.75a2.25 2.25 0 1 1 2.25-2.25Z"/>
    </g>)}
  </>],
  ['Notion', 'Notion for notes.', <>
    <path d="m2 3 16-1 4 3v16l-16 1-4-4Zm0 0 4 3 16-1M6 6v16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/>
    <path fill="currentColor" d="M8 8h4l5 7V9l-1-1h4l-1 1v10h-2l-6-8v7l1 1H8l1-1V9Z"/>
  </>]
]

const directory = [
  ['Operations', 'ops@field.example', 'mail', 'lilac'],
  ['IT help', 'it@field.example', 'cursor', 'mint']
]
export const questions = [
  ['Can I change pods?', 'Yes, after six months, if both leads agree.'],
  ['Who do I ask about pay?', 'The operations lead, Priya.'],
  ['Can I bring my dog?', 'Yes, on Fridays, in the Hobart studio.']
]

export function CopyLink({id}) {
  const [copied, setCopied] = useState(false)
  const label = contents.find(item => item.id === id).title
  async function copy() {
    const url = new URL(location.href)
    url.hash = id
    try {
      await navigator.clipboard.writeText(url.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      window.prompt('Copy this section link', url.href)
    }
  }
  return <button className="copy" onClick={copy} aria-label={`Copy link to ${label}`} title="Copy link to section">
    <Icon name={copied ? 'check' : 'link'} size={19} />
    <span role="status">{copied && 'Copied'}</span>
  </button>
}

export function Index() {
  return <div className="index">
    {chapters.map(({id, title, art, number, tint}) =>
      <a key={id} href={'#'+id} className={'tile ' + tint}>
        <span className="mono">{number}</span><Icon name="down" />
        <Drawing id={art} /><span className="tile-title">{title}</span>
      </a>)}
  </div>
}

const details = {
  work: <>
    <p>We work in pods of five to seven. Each pod has a lead, a producer and designers.</p>
    <p>Pods plan on <strong>Mondays</strong> and show work on <strong>Thursdays.</strong></p>
  </>,
  week: <table>
    <thead><tr><th scope="col">Day</th><th scope="col">What happens</th></tr></thead>
    <tbody>{schedule.map(([day, plan]) => <tr key={day}><th scope="row">{day}</th><td>{plan}</td></tr>)}</tbody>
  </table>,
  tools: <ul className="tools">{tools.map(([name, text, logo]) => <li key={name}>
    <svg viewBox="0 0 24 24" aria-hidden="true">{logo}</svg>
    <span><strong>{name}</strong>{text.slice(name.length)}</span>
  </li>)}</ul>,
  off: <>
    <p><strong>25 days</strong> of leave a year, plus your birthday.</p>
    <p>Book leave in Linear with <strong>two weeks' notice.</strong></p>
    <p>Studio closes <span className="date">24 December to 2 January.</span></p>
  </>,
  hours: <><p>Core hours are <strong>10:00 to 15:00.</strong></p><p>Work from home up to two days a week.</p></>,
  expenses: <>
    <p>Claim within <strong>30 days</strong> in the finance app.</p>
    <p>Meals with clients up to <strong>AUD 80</strong> a head.</p>
    <aside className="callout"><Drawing id="attention"/><span>Ask your producer before any spend over <strong>AUD 500.</strong></span></aside>
  </>,
  growth: <><p>Each person gets <strong>AUD 2,000</strong> a year for learning.</p><p>Reviews happen in March and September.</p></>,
  values: <div className="statements">
    <p>Make it real.</p>
    <p>Say it plainly.</p>
    <p>Leave it <span>better.<svg viewBox="0 0 260 26" aria-hidden="true">
      <path d="M5 21Q104 -2 251 10Q186 11 138 21" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/>
    </svg></span></p>
  </div>
}

export function Chapters() {
  return chapters.map(({id, title, art, number, tint}) =>
    <section className={'chapter ' + tint} key={id} id={id} tabIndex="-1" data-section="">
      <div className="stamp"><span className="mono">{number}</span><Drawing id={art}/></div>
      <div className="text">
        <div className="heading"><h2>{title}</h2><CopyLink id={id}/></div>
        {details[art]}
      </div>
    </section>)
}

export function FAQ({expanded, setExpanded}) {
  return <section id="faq" tabIndex="-1" data-section="">
    <Drawing id="questions"/>
    <div>
      <div className="heading"><h2>Frequently asked questions</h2><CopyLink id="faq"/></div>
      {questions.map(([question, answer], i) =>
        <div className="question" key={question}>
          <h3><button aria-expanded={expanded.includes(i)} aria-controls={'answer-'+i}
            onClick={() => setExpanded(open => open.includes(i) ? open.filter(n => n !== i) : [...open, i])}>
            {question}<span className="disclosure" aria-hidden="true"/>
          </button></h3>
          <div id={'answer-'+i} className="answer" aria-hidden={!expanded.includes(i)}><div><p>{answer}</p></div></div>
        </div>)}
    </div>
  </section>
}

export function Contacts() {
  return <section id="contacts" tabIndex="-1" data-section="">
    <div className="heading"><h2>Contacts</h2><CopyLink id="contacts"/></div>
    <div className="directory">{directory.map(([team, email, art, tint]) =>
      <a key={email} href={'mailto:'+email} className={'person '+tint}>
        <Drawing id={art}/><Icon name="arrow" size={24}/>
        <h3>{team}</h3><span>{email}</span>
      </a>)}</div>
  </section>
}
