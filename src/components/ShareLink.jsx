import { useState } from 'react'

// Short link letters (the Worker's /s/<code> route reads the same): b post, p portfolio item, s series, e episode, r replay.
const LETTER = { post: 'b', project: 'p', series: 's', episode: 'e', replay: 'r' }
export const shortUrl = (kind, id) => `${window.location.origin}/s/${LETTER[kind]}${Number(id).toString(36)}`

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true } catch { /* try the older way */ }
  const ta = document.createElement('textarea')
  ta.value = text
  ta.style.position = 'fixed'
  ta.style.opacity = '0'
  document.body.appendChild(ta)
  ta.select()
  let ok = false
  try { ok = document.execCommand('copy') } catch { /* ignore */ }
  ta.remove()
  return ok
}

function useCopied() {
  const [state, setState] = useState('')
  const run = async (text, label = 'Copied') => {
    setState((await copyText(text)) ? label : 'Could not copy')
    setTimeout(() => setState(''), 2000)
  }
  return [state, run]
}

/* small "Copy link" button for list rows */
export function CopyLink({ kind, id, published = true }) {
  const [state, copy] = useCopied()
  return (
    <button type="button" className="link-btn" onClick={() => copy(shortUrl(kind, id))}
      title={published ? 'Copy the short link' : 'This is a draft. The link works once it is published.'}>
      {state || 'Copy link'}
    </button>
  )
}

/* bigger panel on the editing pages */
export function SharePanel({ kind, id, title, published }) {
  const [state, copy] = useCopied()
  const url = shortUrl(kind, id)
  const text = title ? `${title}\n${url}` : url
  return (
    <div className="share" role="group" aria-label="Share link">
      <p className="share-title">Share link</p>
      {!published && <p className="hint">This is saved as a draft. Tick “Published” and save before you share it, or the link will only open the home page.</p>}
      <div className="row">
        <label className="sr" htmlFor={`share-${kind}`}>Short link</label>
        <input id={`share-${kind}`} readOnly value={url} onFocus={(e) => e.target.select()} />
        <button type="button" className="btn" onClick={() => copy(url, 'Link copied')}>Copy link</button>
      </div>
      <div className="row share-more">
        <button type="button" className="btn btn-ghost" onClick={() => copy(text, 'Title and link copied')}>Copy title and link</button>
        <a className="btn btn-ghost" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
        <a className="btn btn-ghost" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">Facebook</a>
      </div>
      {state && <p className="ok" role="status">{state}</p>}
    </div>
  )
}
