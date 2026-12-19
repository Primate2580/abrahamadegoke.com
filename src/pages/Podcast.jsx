import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useSite } from '../lib/site.jsx'
import { fmtDate, podcastEmbed, usePageTitle } from '../lib/util'

export default function Podcast() {
  const { t } = useSite()
  const [eps, setEps] = useState(null)
  usePageTitle(`${t('podcast.title')} · ${t('site.name')}`, t('podcast.intro'))
  useEffect(() => { api('/api/episodes').then(setEps).catch(() => setEps([])) }, [])

  return (
    <>
      <section className="page-hero grain"><div className="wrap">
        <h1>{t('podcast.title')}</h1>
        <p className="lead">{t('podcast.intro')}</p>
      </div></section>
      <section className="section wrap">
        {eps && eps.length === 0 && <p>{t('podcast.empty')}</p>}
        <ul className="episodes">
          {(eps || []).map((e) => {
            const src = podcastEmbed(e.embed_url)
            return (
              <li key={e.id} className="card">
                <p className="muted">{fmtDate(e.published_at)}</p>
                <h2><Link to={`/podcast/${e.id}`}>{e.title}</Link></h2>
                {e.description && <p>{e.description}</p>}
                {src && <iframe className="embed-audio" src={src} title={e.title} loading="lazy" allow="encrypted-media" referrerPolicy="strict-origin-when-cross-origin" />}
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}
