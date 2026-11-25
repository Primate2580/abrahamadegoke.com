import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useSite } from '../lib/site.jsx'
import { splitTags, usePageTitle } from '../lib/util'

export default function Portfolio() {
  const { t, features } = useSite()
  const [items, setItems] = useState(null)
  const [tag, setTag] = useState('')
  usePageTitle(`${t('portfolio.title')} · ${t('site.name')}`, t('portfolio.intro'))
  useEffect(() => { api('/api/projects').then(setItems).catch(() => setItems([])) }, [])
  const tags = useMemo(() => [...new Set((items || []).flatMap((p) => splitTags(p.tags)))], [items])
  const shown = (items || []).filter((p) => !tag || splitTags(p.tags).includes(tag))
  return (
    <>
      <section className="page-hero grain"><div className="wrap">
        <h1>{t('portfolio.title')}</h1>
        <p className="lead">{t('portfolio.intro')}</p>
      </div></section>
      <section className="section wrap">
        {tags.length > 0 && (
          <div className="filters" role="group" aria-label="Filter by tag">
            <button className={!tag ? 'on' : ''} aria-pressed={!tag} onClick={() => setTag('')}>{t('portfolio.all')}</button>
            {tags.map((g) => <button key={g} className={tag === g ? 'on' : ''} aria-pressed={tag === g} onClick={() => setTag(g)}>{g}</button>)}
          </div>
        )}
        {items && items.length === 0 && <p>{t('portfolio.empty')}</p>}
        <ul className={`cards ${features.portfolioLayout === 'bento' ? 'bento' : ''}`}>
          {shown.map((p) => (
            <li key={p.id}>
              <Link to={`/portfolio/${p.slug}`} className="tile">
                <span className="tile-img">{p.cover ? <img src={p.cover} alt="" loading="lazy" /> : <span className="tile-blank" />}</span>
                <span className="tile-title">{p.title}</span>
                {p.summary && <span className="tile-text">{p.summary}</span>}
                <span className="tags">{splitTags(p.tags).map((g) => <i key={g}>{g}</i>)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
