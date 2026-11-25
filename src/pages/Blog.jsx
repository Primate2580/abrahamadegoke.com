import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useSite } from '../lib/site.jsx'
import { fmtDate, splitTags, usePageTitle } from '../lib/util'

export default function Blog() {
  const { t } = useSite()
  const [posts, setPosts] = useState(null)
  usePageTitle(`${t('blog.title')} · ${t('site.name')}`, t('blog.intro'))
  useEffect(() => { api('/api/posts').then(setPosts).catch(() => setPosts([])) }, [])
  return (
    <>
      <section className="page-hero grain"><div className="wrap">
        <h1>{t('blog.title')}</h1>
        <p className="lead">{t('blog.intro')}</p>
      </div></section>
      <section className="section wrap">
        {posts && posts.length === 0 && <p>{t('blog.empty')}</p>}
        <ul className="cards">
          {(posts || []).map((p) => (
            <li key={p.id}>
              <Link to={`/blog/${p.slug}`} className="tile">
                <span className="tile-img">{p.cover ? <img src={p.cover} alt="" loading="lazy" /> : <span className="tile-blank" />}</span>
                <span className="muted tile-date">{fmtDate(p.published_at)}</span>
                <span className="tile-title">{p.title}</span>
                {p.excerpt && <span className="tile-text">{p.excerpt}</span>}
                <span className="tags">{splitTags(p.tags).map((g) => <i key={g}>{g}</i>)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
