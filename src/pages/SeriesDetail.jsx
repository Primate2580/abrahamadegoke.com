import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useSite } from '../lib/site.jsx'
import { fmtDate, podcastEmbed, usePageTitle } from '../lib/util'

export default function SeriesDetail() {
  const { slug } = useParams()
  const { t } = useSite()
  const [data, setData] = useState(undefined)
  useEffect(() => { setData(undefined); api('/api/series/' + slug).then(setData).catch(() => setData(null)) }, [slug])
  usePageTitle(data ? `${data.series.title} · ${t('site.name')}` : undefined, data?.series.description)

  if (data === null) return (
    <section className="page-hero"><div className="wrap"><h1>{t('ui.notfound.title')}</h1><p><Link to="/series" className="inline-link">{t('series.back')}</Link></p></div></section>
  )
  return (
    <>
      <section className="page-hero grain"><div className="wrap">
        <h1 className="post-title">{data ? data.series.title : '…'}</h1>
        {data && <p className="lead">{data.series.description}</p>}
      </div></section>
      {data && (
        <article className="section wrap narrow">
          {data.series.cover && <img className="post-cover" src={data.series.cover} alt="" />}
          <h2>{t('series.items')}</h2>
          <ol className="series-list">
            {data.items.map((it, i) => (
              <li key={`${it.kind}-${it.id}`}>
                <span className="series-n" aria-hidden="true">{i + 1}</span>
                <div>
                  <h3>{it.title}</h3>
                  <p className="muted">{fmtDate(it.published_at || it.streamed_at)}</p>
                  {it.kind === 'post' && <><p>{it.excerpt}</p><Link className="inline-link" to={`/blog/${it.slug}`}>{t('series.read')}</Link></>}
                  {it.kind === 'episode' && podcastEmbed(it.embed_url) && <iframe className="embed-audio" src={podcastEmbed(it.embed_url)} title={it.title} loading="lazy" allow="encrypted-media" referrerPolicy="strict-origin-when-cross-origin" />}
                  {it.kind === 'replay' && <div className="player"><iframe src={`https://www.youtube.com/embed/${it.youtube_id}?rel=0&modestbranding=1`} title={it.title} loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /></div>}
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-lg"><Link to="/series" className="inline-link">{t('series.back')}</Link></p>
        </article>
      )}
    </>
  )
}
