import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useSite } from '../lib/site.jsx'
import { fmtDate, splitTags, usePageTitle } from '../lib/util'
import RichText from '../components/RichText.jsx'
import MediaEmbed from '../components/MediaEmbed.jsx'

export default function Post() {
  const { slug } = useParams()
  const { t } = useSite()
  const [post, setPost] = useState(undefined)
  useEffect(() => { setPost(undefined); api('/api/posts/' + slug).then(setPost).catch(() => setPost(null)) }, [slug])
  usePageTitle(post ? `${post.title} · ${t('site.name')}` : undefined, post?.excerpt)

  if (post === null) return (
    <section className="page-hero"><div className="wrap"><h1>Article not found</h1><p><Link to="/blog" className="inline-link">{t('blog.back')}</Link></p></div></section>
  )
  return (
    <>
      <section className="page-hero grain"><div className="wrap">
        <h1 className="post-title">{post ? post.title : '…'}</h1>
        {post && <p className="lead">{fmtDate(post.published_at)}{splitTags(post.tags).length > 0 && ` · ${splitTags(post.tags).join(', ')}`}</p>}
      </div></section>
      {post && (
        <article className="section wrap narrow">
          {post.cover && <img className="post-cover" src={post.cover} alt="" />}
          <MediaEmbed video={post.video_url} audio={post.audio_url} title={post.title} />
          <RichText html={post.body} />
          <p className="mt-lg"><Link to="/blog" className="inline-link">{t('blog.back')}</Link></p>
        </article>
      )}
    </>
  )
}
