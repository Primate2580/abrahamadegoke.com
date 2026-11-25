import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useSite } from '../lib/site.jsx'
import { ytId } from '../lib/util'

// Floating "live now" card while browsing other pages. It stays mounted as you move between pages,
// so once started it keeps playing. (Opening the Live page uses the main player instead.)
export default function MiniPlayer() {
  const { live, features, t } = useSite()
  const { pathname } = useLocation()
  const [playing, setPlaying] = useState(false)
  const [closed, setClosed] = useState('')
  const id = ytId(live.videoUrl)
  const key = id || 'live'
  if (!features.miniPlayer || live.status !== 'live' || pathname === '/live' || pathname.startsWith('/admin') || closed === key) return null
  return (
    <aside className="mini" aria-label={t('ui.mini.live')}>
      {id && (playing
        ? <div className="mini-video"><iframe src={`https://www.youtube.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`} title={t('ui.mini.live')} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /></div>
        : <button className="mini-thumb" onClick={() => setPlaying(true)} aria-label={t('ui.mini.play')}>
            <img src={`https://i.ytimg.com/vi/${id}/mqdefault.jpg`} alt="" />
            <span className="mini-play" aria-hidden="true" />
          </button>)}
      <div className="mini-row">
        <span className="badge badge-live"><i aria-hidden="true" />{t('ui.mini.live')}</span>
        <Link to="/live" className="inline-link">{t('ui.mini.open')}</Link>
        <button className="mini-close" onClick={() => setClosed(key)} aria-label={t('ui.mini.close')}>×</button>
      </div>
    </aside>
  )
}
