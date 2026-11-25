import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useSite } from '../lib/site.jsx'
import { usePageTitle } from '../lib/util'

export default function Series() {
  const { t } = useSite()
  const [list, setList] = useState(null)
  usePageTitle(`${t('series.title')} · ${t('site.name')}`, t('series.intro'))
  useEffect(() => { api('/api/series').then(setList).catch(() => setList([])) }, [])
  return (
    <>
      <section className="page-hero grain"><div className="wrap">
        <h1>{t('series.title')}</h1>
        <p className="lead">{t('series.intro')}</p>
      </div></section>
      <section className="section wrap">
        {list && list.length === 0 && <p>{t('series.empty')}</p>}
        <ul className="cards">
          {(list || []).map((s) => (
            <li key={s.id}>
              <Link to={`/series/${s.slug}`} className="tile">
                <span className="tile-img">{s.cover ? <img src={s.cover} alt="" loading="lazy" /> : <span className="tile-blank" />}</span>
                <span className="muted tile-date">{s.count} {t('series.count')}</span>
                <span className="tile-title">{s.title}</span>
                {s.description && <span className="tile-text">{s.description}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
