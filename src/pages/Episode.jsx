import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useSite } from '../lib/site.jsx'
import { fmtDate, podcastEmbed, usePageTitle } from '../lib/util'

export default function Episode() {
  const { id } = useParams()
  const { t } = useSite()
  const [ep, setEp] = useState(undefined)
  useEffect(() => { setEp(undefined); api('/api/episodes/' + id).then(setEp).catch(() => setEp(null)) }, [id])
  usePageTitle(ep ? `${ep.title} · ${t('site.name')}` : undefined, ep?.description)

  if (ep === null) return (
    <section className="page-hero"><div className="wrap"><h1>{t('ui.notfound.title')}</h1><p><Link to="/podcast" className="inline-link">{t('podcast.back')}</Link></p></div></section>
  )
  const src = ep ? podcastEmbed(ep.embed_url) : ''
  return (
    <>
      <section className="page-hero grain"><div className="wrap">
        <h1 className="post-title">{ep ? ep.title : '…'}</h1>
        {ep && <p className="lead">{fmtDate(ep.published_at)}</p>}
      </div></section>
      {ep && (
        <article className="section wrap narrow">
          {ep.description && <p>{ep.description}</p>}
          {src && <iframe className="embed-audio" src={src} title={ep.title} allow="encrypted-media" referrerPolicy="strict-origin-when-cross-origin" />}
          <p className="mt-lg"><Link to="/podcast" className="inline-link">{t('podcast.back')}</Link></p>
        </article>
      )}
    </>
  )
}
