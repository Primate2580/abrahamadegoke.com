import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useSite } from '../lib/site.jsx'
import { fmtDate, isChannelId, usePageTitle, ytId } from '../lib/util'
import StatusBadge from '../components/StatusBadge.jsx'
import Countdown from '../components/Countdown.jsx'
import NotifyForm from '../components/NotifyForm.jsx'

const YT = 'https://www.youtube.com/embed/'
const OPTS = 'rel=0&modestbranding=1'

export default function Live() {
  const { t, live } = useSite()
  const [replays, setReplays] = useState([])
  const [picked, setPicked] = useState(null)
  const [params] = useSearchParams()
  const wanted = params.get('replay')
  usePageTitle(`${t('live.title')} · ${t('site.name')}`, t('live.intro'))
  useEffect(() => { api('/api/replays').then(setReplays).catch(() => {}) }, [])
  // a shared link like /live?replay=12 opens that replay straight away
  useEffect(() => {
    if (!wanted || !replays.length) return
    const r = replays.find((x) => String(x.id) === wanted)
    if (r) setPicked(r)
  }, [wanted, replays])

  // Decide what the player shows
  let replay = picked || (live.status === 'replay' ? replays[0] : null)
  let src = ''
  if (replay) src = `${YT}${replay.youtube_id}?${OPTS}`
  else if (live.status === 'live' || live.status === 'soon') {
    if (live.mode === 'video') { const id = ytId(live.videoUrl); if (id) src = `${YT}${id}?${OPTS}` }
    else if (isChannelId(live.channelId)) src = `${YT}live_stream?channel=${live.channelId.trim()}&${OPTS}`
  }
  const status = picked ? 'replay' : live.status

  // Chat needs a video id (YouTube has no channel-based chat embed)
  const chatId = ytId(live.chatVideoId) || (live.mode === 'video' ? ytId(live.videoUrl) : '')
  const showChat = live.chat && !replay && (live.status === 'live' || live.status === 'soon') && chatId
  const chatSrc = showChat ? `https://www.youtube.com/live_chat?v=${chatId}&embed_domain=${window.location.hostname}` : ''

  const ytLink = live.youtubeUrl || (isChannelId(live.channelId) ? `https://www.youtube.com/channel/${live.channelId.trim()}/live` : '')
  const showCountdown = live.nextStreamAt && live.status !== 'live' && !replay

  return (
    <>
      <section className="page-hero grain"><div className="wrap">
        <StatusBadge status={status} />
        <h1>{t('live.title')}</h1>
        <p className="lead">{t('live.intro')}</p>
      </div></section>

      <section className="section wrap">
        <div className={`live-grid ${chatSrc ? 'with-chat' : ''}`}>
          <div>
            {src ? (
              <div className="player">
                <iframe src={src} title="Livestream player" allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
              </div>
            ) : (
              <div className="player player-empty">
                <h2>{t('live.offline.title')}</h2>
                <p>{t('live.offline.text')}</p>
              </div>
            )}
            {picked && <button className="btn btn-ghost mt" onClick={() => setPicked(null)}>Back to the live player</button>}
            <div className="btn-row mt">
              {ytLink && <a className="btn" href={ytLink} target="_blank" rel="noopener noreferrer">{t('live.btn.youtube')}</a>}
              {live.facebookUrl && <a className="btn btn-ghost" href={live.facebookUrl} target="_blank" rel="noopener noreferrer">{t('live.btn.facebook')}</a>}
            </div>
          </div>
          {chatSrc && (
            <aside className="chat">
              <h2 className="sr">{t('live.chat.title')}</h2>
              <iframe src={chatSrc} title={t('live.chat.title')} />
            </aside>
          )}
        </div>

        {showCountdown && <Countdown to={live.nextStreamAt} title={live.nextTitle} />}
        <NotifyForm />

        <h2 className="mt-lg">{t('live.replays.title')}</h2>
        {replays.length === 0 ? <p>{t('live.replays.empty')}</p> : (
          <ul className="replay-grid">
            {replays.map((r) => (
              <li key={r.id}>
                <button className="replay" onClick={() => { setPicked(r); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
                  <img src={`https://i.ytimg.com/vi/${r.youtube_id}/mqdefault.jpg`} alt="" loading="lazy" />
                  <span className="replay-title">{r.title}</span>
                  <span className="replay-date">{fmtDate(r.streamed_at)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
