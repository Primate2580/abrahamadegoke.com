import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useSite } from '../lib/site.jsx'
import { languageNames } from '../../shared/languages.js'

export default function Header() {
  const { t, brand, features, giving, languages, lang, setLang, mode, setMode } = useSite()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [pi, setPi] = useState(0)
  const { pathname } = useLocation()
  const phrases = t('menu.phrases').split('\n').filter(Boolean)

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 80)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', esc)
    return () => { window.removeEventListener('keydown', esc); document.body.style.overflow = '' }
  }, [open])
  useEffect(() => {
    if (!open || phrases.length < 2) return
    const id = setInterval(() => setPi((i) => (i + 1) % phrases.length), 2600)
    return () => clearInterval(id)
  }, [open, phrases.length])

  const links = [['/', 'nav.home'], ['/about', 'nav.about'], ['/live', 'nav.live'], ['/podcast', 'nav.podcast'], ['/series', 'nav.series'], ['/blog', 'nav.blog'], ['/portfolio', 'nav.portfolio']]
  if (giving?.on) links.push(['/give', 'nav.give'])
  links.push(['/book', 'nav.book'], ['/contact', 'nav.contact'])

  return (
    <>
      <a className="skip" href="#main">{t('ui.skip')}</a>
      <header className={`site-header ${scrolled ? 'pill' : ''}`}>
        <Link to="/" className="brand" aria-label={t('site.name')}>{brand?.logoUrl ? <img className="brand-logo" src={brand.logoUrl} alt="" /> : t('site.name')}</Link>
        <button className="menu-btn" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(true)}>{t('ui.menu')}</button>
      </header>
      {open && (
        <div id="menu" className="menu" role="dialog" aria-modal="true" aria-label={t('ui.menu')}>
          <div className="menu-frame">
            <button className="menu-close" onClick={() => setOpen(false)} autoFocus>{t('ui.close')}</button>
            <nav>
              {links.map(([to, key]) => <NavLink key={to} to={to} end className="menu-link">{t(key)}</NavLink>)}
            </nav>
            {phrases.length > 0 && <p className="menu-phrase" key={pi}>{phrases[pi % phrases.length]}</p>}
            <div className="menu-tools">
              {features.darkMode && (
                <button className="menu-tool" onClick={() => setMode(mode === 'dark' ? 'light' : 'dark')} aria-pressed={mode === 'dark'}>
                  {mode === 'dark' ? t('ui.light') : t('ui.dark')}
                </button>
              )}
              {languages.length > 1 && (
                <div className="menu-langs" role="group" aria-label={t('ui.language')}>
                  {languages.map((l) => (
                    <button key={l} className={`menu-tool ${l === lang ? 'on' : ''}`} aria-pressed={l === lang} onClick={() => setLang(l)} lang={l}>{languageNames[l] || l}</button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
