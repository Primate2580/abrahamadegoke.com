import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useSite } from '../lib/site.jsx'
import { fmtDate } from '../lib/util'

function Tile({ to, cover, title, text, meta }) {
  return (
    <Link to={to} className="tile">
      <span className="tile-img">{cover ? <img src={cover} alt="" loading="lazy" /> : <span className="tile-blank" />}</span>
      {meta && <span className="muted tile-date">{meta}</span>}
      <span className="tile-title">{title}</span>
      {text && <span className="tile-text">{text}</span>}
    </Link>
  )
}

export function SeriesStrip() {
  const { t } = useSite()
  const [items, setItems] = useState([])
  useEffect(() => { api('/api/series').then((r) => setItems(r.slice(0, 3))).catch(() => {}) }, [])
  if (!items.length) return null
  return (
    <section className="section wrap">
      <h2>{t('home.series.title')}</h2>
      <ul className="cards">
        {items.map((s) => <li key={s.id}><Tile to={`/series/${s.slug}`} cover={s.cover} title={s.title} text={s.description} meta={`${s.count} ${t('series.count')}`} /></li>)}
      </ul>
      <p className="mt"><Link className="btn btn-ghost" to="/series">{t('home.series.btn')}</Link></p>
    </section>
  )
}

export function LatestPosts() {
  const { t } = useSite()
  const [items, setItems] = useState([])
  useEffect(() => { api('/api/posts').then((r) => setItems(r.slice(0, 3))).catch(() => {}) }, [])
  if (!items.length) return null
  return (
    <section className="section wrap">
      <h2>{t('home.posts.title')}</h2>
      <ul className="cards">
        {items.map((p) => <li key={p.id}><Tile to={`/blog/${p.slug}`} cover={p.cover} title={p.title} text={p.excerpt} meta={fmtDate(p.published_at)} /></li>)}
      </ul>
      <p className="mt"><Link className="btn btn-ghost" to="/blog">{t('home.posts.btn')}</Link></p>
    </section>
  )
}
