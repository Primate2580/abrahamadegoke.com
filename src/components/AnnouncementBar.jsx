import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSite } from '../lib/site.jsx'

const KEY = 'ann-dismissed'

export default function AnnouncementBar() {
  const { announcement } = useSite()
  const [gone, setGone] = useState(() => {
    try { return sessionStorage.getItem(KEY) === (announcement?.text || '') && !!announcement?.text } catch { return false }
  })
  const visible = !!(announcement?.on && announcement.text && !gone)
  // lets other floating things (the mini player) sit above the bar
  useEffect(() => {
    document.documentElement.classList.toggle('has-ann', visible)
    return () => document.documentElement.classList.remove('has-ann')
  }, [visible])
  if (!visible) return null
  const close = () => { try { sessionStorage.setItem(KEY, announcement.text) } catch { /* ignore */ } setGone(true) }
  const external = /^https?:/.test(announcement.link || '')
  return (
    <div className="ann" role="region" aria-label="Announcement">
      <p>{announcement.text}</p>
      {announcement.link && announcement.label && (external
        ? <a className="btn" href={announcement.link}>{announcement.label}</a>
        : <Link className="btn" to={announcement.link}>{announcement.label}</Link>)}
      <button className="ann-close" onClick={close} aria-label="Dismiss announcement">×</button>
    </div>
  )
}
