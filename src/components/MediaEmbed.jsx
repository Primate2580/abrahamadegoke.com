import { audioSource, videoSource } from '../lib/util'

export default function MediaEmbed({ video, audio, title = '' }) {
  const v = videoSource(video)
  const a = audioSource(audio)
  if (!v && !a) return null
  return (
    <div className="embeds">
      {v && (v.kind === 'youtube'
        ? <div className="player"><iframe src={v.src} title={`Video: ${title}`} loading="lazy" allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /></div>
        : <video className="video-file" src={v.src} controls preload="metadata" playsInline />)}
      {a && (a.kind === 'file'
        ? <audio className="audio-file" src={a.src} controls preload="none" />
        : <iframe className="embed-audio" src={a.src} title={`Audio: ${title}`} loading="lazy" allow="encrypted-media" referrerPolicy="strict-origin-when-cross-origin" />)}
    </div>
  )
}
