import { useState } from 'react'
import { api } from '../lib/api'
import { useSite } from '../lib/site.jsx'
import { defaults } from '../../shared/content.js'
import { sectionDefs, mergeSections } from '../../shared/sections.js'
import { languageNames } from '../../shared/languages.js'
import HeroImage, { heroDefaults } from '../components/HeroImage.jsx'
import { LibraryButton } from './AdminMedia.jsx'

function Msg({ ok, error }) {
  if (error) return <p className="error" role="alert">{error}</p>
  if (ok) return <p className="ok" role="status">{ok}</p>
  return null
}

/* ---------- hero photo editor ---------- */
const HEROES = {
  home: { label: 'Home page hero', key: 'home.hero.image', fade: 'left' },
  about: { label: 'About page portrait', key: 'about.image', fade: undefined },
}
const SLIDERS = [
  ['zoom', 'Zoom', 100, 300, 1, '%'], ['x', 'Move left / right', -50, 50, 1, '%'], ['y', 'Move up / down', -50, 50, 1, '%'],
  ['rotate', 'Rotate', -45, 45, 1, '°'], ['brightness', 'Brightness', 50, 150, 1, '%'], ['contrast', 'Contrast', 50, 150, 1, '%'],
  ['saturate', 'Saturation', 0, 200, 1, '%'], ['warmth', 'Warmth (cool to warm)', -100, 100, 1, ''], ['hue', 'Hue', -180, 180, 1, '°'],
  ['gray', 'Black and white', 0, 100, 1, '%'], ['sharp', 'Sharpness', 0, 100, 1, ''], ['blur', 'Blur', 0, 20, 1, 'px'],
  ['opacity', 'Opacity', 20, 100, 1, '%'], ['soft', 'Soft edge', 0, 60, 1, ''],
]

export function HeroEditor() {
  const site = useSite()
  const [id, setId] = useState('home')
  const [all, setAll] = useState(site.heroes || {})
  const [srcs, setSrcs] = useState({})
  const [ok, setOk] = useState('')
  const [err, setErr] = useState('')
  const h = HEROES[id]
  const src = srcs[h.key] ?? site.content[h.key] ?? defaults[h.key]
  const s = { ...heroDefaults, ...(all[id] || {}) }
  const set = (k, v) => setAll({ ...all, [id]: { ...s, [k]: v } })
  const save = async () => {
    setOk(''); setErr('')
    try {
      await api('/api/admin/settings/heroes', { method: 'PUT', body: all })
      if (Object.keys(srcs).length) await api('/api/admin/settings/content', { method: 'PUT', body: { ...site.content, ...srcs } })
      setSrcs({}); await site.reload(); setOk('Hero photo settings saved.')
    } catch (x) { setErr(x.message) }
  }
  return (
    <>
      <h1>Hero photos</h1>
      <div className="adm-tabs" role="tablist">
        {Object.entries(HEROES).map(([k, v]) => <button key={k} role="tab" aria-selected={id === k} className={id === k ? 'on' : ''} onClick={() => setId(k)}>{v.label}</button>)}
      </div>
      <div className="adm-two">
        <div>
          <label htmlFor="hs">Photo link</label>
          <div className="row">
            <input id="hs" value={src} onChange={(e) => setSrcs({ ...srcs, [h.key]: e.target.value })} />
            <LibraryButton type="image" onPick={(u) => setSrcs({ ...srcs, [h.key]: u })} />
          </div>
          <div className="sliders">
            {SLIDERS.map(([k, label, min, max, step, unit]) => (
              <div key={k} className="slider">
                <label htmlFor={`sl-${k}`}>{label}: <strong>{s[k]}{unit}</strong></label>
                <input id={`sl-${k}`} type="range" min={min} max={max} step={step} value={s[k]} onChange={(e) => set(k, Number(e.target.value))} />
              </div>
            ))}
          </div>
          <label className="check"><input type="checkbox" checked={s.flipH} onChange={(e) => set('flipH', e.target.checked)} /> Flip left to right</label>
          <label className="check"><input type="checkbox" checked={s.flipV} onChange={(e) => set('flipV', e.target.checked)} /> Flip top to bottom</label>
          <Msg ok={ok} error={err} />
          <div className="btn-row mt">
            <button className="btn" onClick={save}>Save hero photos</button>
            <button className="btn btn-ghost" onClick={() => setAll({ ...all, [id]: {} })}>Reset this photo</button>
          </div>
        </div>
        <aside className="adm-preview" aria-label="Photo preview">
          <p className="muted">Preview ({h.label})</p>
          <div className={id === 'home' ? 'hero-preview' : 'about-preview'}>
            {src ? <HeroImage id="preview" src={src} settings={s} fade={h.fade} /> : <p className="hint">No photo yet. Choose one from the library.</p>}
          </div>
        </aside>
      </div>
    </>
  )
}

/* ---------- section manager ---------- */
export function SectionManager() {
  const site = useSite()
  const [state, setState] = useState(() => Object.fromEntries(Object.keys(sectionDefs).map((p) => [p, mergeSections(p, site.sections?.[p])])))
  const [ok, setOk] = useState('')
  const [err, setErr] = useState('')
  const label = (p, id) => sectionDefs[p].find((d) => d.id === id)?.label || id
  const fixed = (p, id) => !!sectionDefs[p].find((d) => d.id === id)?.fixed
  const move = (p, i, d) => {
    const list = [...state[p]]
    const j = i + d
    if (j < 0 || j >= list.length || fixed(p, list[j].id) || fixed(p, list[i].id)) return
    ;[list[i], list[j]] = [list[j], list[i]]
    setState({ ...state, [p]: list })
  }
  const toggle = (p, i) => setState({ ...state, [p]: state[p].map((s, k) => (k === i ? { ...s, visible: !s.visible } : s)) })
  const save = async () => {
    setOk(''); setErr('')
    try { await api('/api/admin/settings/sections', { method: 'PUT', body: state }); await site.reload(); setOk('Sections saved.') }
    catch (x) { setErr(x.message) }
  }
  return (
    <>
      <h1>Sections</h1>
      <p>Show, hide and reorder the sections on each page. Sections with nothing to show (for example no testimonials yet) stay hidden automatically.</p>
      {Object.keys(sectionDefs).map((p) => (
        <div key={p}>
          <h2>{p === 'home' ? 'Home page' : 'About page'}</h2>
          <ul className="sec-list">
            {state[p].map((s, i) => (
              <li key={s.id}>
                <label className="check">
                  <input type="checkbox" checked={s.visible} disabled={fixed(p, s.id)} onChange={() => toggle(p, i)} />
                  {label(p, s.id)}{fixed(p, s.id) && <small> (always shown, stays on top)</small>}
                </label>
                {!fixed(p, s.id) && (
                  <span className="sec-moves">
                    <button type="button" onClick={() => move(p, i, -1)} aria-label={`Move ${label(p, s.id)} up`}>↑</button>
                    <button type="button" onClick={() => move(p, i, 1)} aria-label={`Move ${label(p, s.id)} down`}>↓</button>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
      <Msg ok={ok} error={err} />
      <button className="btn mt" onClick={save}>Save sections</button>
    </>
  )
}

/* ---------- features: dark mode, mini player, portfolio layout, languages ---------- */
export function FeaturesAdmin() {
  const site = useSite()
  const [f, setF] = useState(site.features)
  const [langs, setLangs] = useState(site.languages)
  const [ok, setOk] = useState('')
  const [err, setErr] = useState('')
  const toggleLang = (l) => setLangs(langs.includes(l) ? langs.filter((x) => x !== l) : [...langs, l])
  const save = async (e) => {
    e.preventDefault(); setOk(''); setErr('')
    try {
      await api('/api/admin/settings/features', { method: 'PUT', body: f })
      await api('/api/admin/settings/languages', { method: 'PUT', body: ['en', ...langs.filter((l) => l !== 'en')] })
      await site.reload(); setOk('Features saved.')
    } catch (x) { setErr(x.message) }
  }
  return (
    <form onSubmit={save} className="adm-form">
      <h1>Features</h1>
      <label className="check"><input type="checkbox" checked={f.darkMode} onChange={(e) => setF({ ...f, darkMode: e.target.checked })} /> Let visitors switch to dark mode (in the menu)</label>
      <label className="check"><input type="checkbox" checked={f.miniPlayer} onChange={(e) => setF({ ...f, miniPlayer: e.target.checked })} /> Show a small “Live now” player on other pages while a broadcast is live</label>
      <fieldset>
        <legend>Portfolio layout</legend>
        <label><input type="radio" name="pl" checked={f.portfolioLayout !== 'bento'} onChange={() => setF({ ...f, portfolioLayout: 'grid' })} /> Even grid</label>
        <label><input type="radio" name="pl" checked={f.portfolioLayout === 'bento'} onChange={() => setF({ ...f, portfolioLayout: 'bento' })} /> Bento (mixed tile sizes)</label>
      </fieldset>
      <fieldset>
        <legend>Languages</legend>
        <p className="hint">English is always on. Visitors get a language switcher in the menu when you add one more. Then translate the page text in Page content (pick the language at the top). Articles, episodes and projects stay in the language they were written in.</p>
        {Object.entries(languageNames).filter(([l]) => l !== 'en').map(([l, name]) => (
          <label key={l} className="check"><input type="checkbox" checked={langs.includes(l)} onChange={() => toggleLang(l)} /> {name}</label>
        ))}
      </fieldset>
      <Msg ok={ok} error={err} />
      <button className="btn" type="submit">Save features</button>
    </form>
  )
}

/* ---------- giving ---------- */
export function GivingAdmin() {
  const site = useSite()
  const [g, setG] = useState({ on: false, link: '', bank: '', ...site.giving })
  const [ok, setOk] = useState('')
  const [err, setErr] = useState('')
  const save = async (e) => {
    e.preventDefault(); setOk(''); setErr('')
    try { await api('/api/admin/settings/giving', { method: 'PUT', body: g }); await site.reload(); setOk('Giving saved.') }
    catch (x) { setErr(x.message) }
  }
  return (
    <form onSubmit={save} className="adm-form">
      <h1>Giving</h1>
      <p>Payments happen on your payment provider's page (for example a Paystack, Flutterwave or PayPal link). The site never handles card details.</p>
      <label className="check"><input type="checkbox" checked={g.on} onChange={(e) => setG({ ...g, on: e.target.checked })} /> Show giving on the site (adds a Give page and the Giving section)</label>
      <label htmlFor="gl">Online giving link</label>
      <input id="gl" value={g.link} onChange={(e) => setG({ ...g, link: e.target.value })} placeholder="https://paystack.com/pay/…" />
      <label htmlFor="gb">Bank transfer details (optional, one line each)</label>
      <textarea id="gb" rows="5" value={g.bank} onChange={(e) => setG({ ...g, bank: e.target.value })} placeholder={'Account name: …\nBank: …\nAccount number: …'} />
      <p className="hint">The heading and wording are edited in Page content, Give.</p>
      <Msg ok={ok} error={err} />
      <button className="btn" type="submit">Save giving</button>
    </form>
  )
}
