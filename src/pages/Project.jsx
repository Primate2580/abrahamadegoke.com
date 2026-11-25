import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useSite } from '../lib/site.jsx'
import { splitTags, usePageTitle } from '../lib/util'
import RichText from '../components/RichText.jsx'
import MediaEmbed from '../components/MediaEmbed.jsx'

export default function Project() {
  const { slug } = useParams()
  const { t } = useSite()
  const [p, setP] = useState(undefined)
  useEffect(() => { setP(undefined); api('/api/projects/' + slug).then(setP).catch(() => setP(null)) }, [slug])
  usePageTitle(p ? `${p.title} · ${t('site.name')}` : undefined, p?.summary)

  if (p === null) return (
    <section className="page-hero"><div className="wrap"><h1>Project not found</h1><p><Link to="/portfolio" className="inline-link">{t('portfolio.back')}</Link></p></div></section>
  )
  let gallery = []
  try { gallery = JSON.parse(p?.gallery || '[]').filter((u) => typeof u === 'string') } catch { /* ignore bad data */ }
  return (
    <>
      <section className="page-hero grain"><div className="wrap">
        <h1 className="post-title">{p ? p.title : '…'}</h1>
        {p && <p className="lead">{p.summary}</p>}
        {p && <p className="tags tags-light">{splitTags(p.tags).map((g) => <i key={g}>{g}</i>)}</p>}
      </div></section>
      {p && (
        <article className="section wrap narrow">
          {p.cover && <img className="post-cover" src={p.cover} alt="" />}
          <MediaEmbed video={p.video_url} title={p.title} />
          <RichText html={p.body} />
          {gallery.length > 0 && (
            <>
              <h2 className="mt-lg">{t('portfolio.gallery')}</h2>
              <ul className="gallery">{gallery.map((u) => <li key={u}><img src={u} alt="" loading="lazy" /></li>)}</ul>
            </>
          )}
          <p className="mt-lg"><Link to="/portfolio" className="inline-link">{t('portfolio.back')}</Link></p>
        </article>
      )}
    </>
  )
}
