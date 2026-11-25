import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useSite } from '../lib/site.jsx'

export default function Testimonials() {
  const { t } = useSite()
  const [items, setItems] = useState([])
  useEffect(() => { api('/api/testimonials').then(setItems).catch(() => {}) }, [])
  if (!items.length) return null
  const card = (it, hidden) => (
    <figure className="quote" key={(hidden ? 'b' : 'a') + it.id} aria-hidden={hidden || undefined}>
      <blockquote>{it.quote}</blockquote>
      <figcaption>
        {it.photo && <img src={it.photo} alt="" loading="lazy" />}
        <span><strong>{it.name}</strong>{it.role && <small>{it.role}</small>}</span>
      </figcaption>
    </figure>
  )
  return (
    <section className="section testimonials" aria-label={t('testimonials.title')}>
      <div className="wrap"><h2>{t('testimonials.title')}</h2></div>
      <div className="marquee" tabIndex="0">
        <div className="marquee-track">
          {items.map((it) => card(it, false))}
          {items.length > 1 && items.map((it) => card(it, true))}
        </div>
      </div>
    </section>
  )
}
