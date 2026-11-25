import { createContext, useContext, useEffect, useState } from 'react'
import { api } from './api'
import { defaults, defaultLive } from '../../shared/content.js'
import { themeToCss } from '../../shared/theme.js'
import { visibleSections } from '../../shared/sections.js'

const Ctx = createContext(null)
export const useSite = () => useContext(Ctx)

const EMPTY = {
  content: {}, theme: { preset: 'sandstone', overrides: {} }, live: defaultLive,
  announcement: { on: false, text: '', label: '', link: '' }, brand: { logoUrl: '' },
  heroes: {}, sections: {}, giving: { on: false, link: '', bank: '' }, languages: ['en'], i18n: {},
  features: { darkMode: true, miniPlayer: true, portfolioLayout: 'grid' },
}
const read = (k, d) => { try { return localStorage.getItem(k) || d } catch { return d } }
const write = (k, v) => { try { localStorage.setItem(k, v) } catch { /* private mode */ } }

export function SiteProvider({ children }) {
  const [data, setData] = useState(EMPTY)
  const [ready, setReady] = useState(false)
  const [mode, setModeState] = useState(() => (read('mode', 'light') === 'dark' ? 'dark' : 'light'))
  const [lang, setLangState] = useState(() => read('lang', 'en'))

  const reload = () => api('/api/public').then((d) => setData({ ...EMPTY, ...d })).catch(() => {}).finally(() => setReady(true))
  useEffect(() => { reload() }, [])
  useEffect(() => { document.documentElement.style.cssText = themeToCss(data.theme) }, [data.theme])

  const activeLang = data.languages.includes(lang) ? lang : 'en'
  const activeMode = data.features.darkMode ? mode : 'light'
  useEffect(() => { document.documentElement.lang = activeLang }, [activeLang])

  const setMode = (m) => { setModeState(m); write('mode', m) }
  const setLang = (l) => { setLangState(l); write('lang', l) }

  // English uses the saved overrides or the built-in default; other languages fall back to English.
  const t = (key) => (activeLang !== 'en' && data.i18n?.[activeLang]?.[key]) || data.content[key] || defaults[key] || ''
  const sections = (page) => visibleSections(page, data.sections?.[page])

  return (
    <Ctx.Provider value={{ ...data, ready, reload, t, sections, mode: activeMode, setMode, lang: activeLang, setLang }}>
      {children}
    </Ctx.Provider>
  )
}
