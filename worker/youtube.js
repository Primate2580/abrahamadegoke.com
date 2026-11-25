// YouTube auto-status module (kept separate from the rest of the Worker).
// Uses the YouTube Data API v3 with the channel's "uploads" playlist: 2 quota units per check
// (the free quota is 10,000 units a day), instead of the 100-unit search call.
const API = 'https://www.googleapis.com/youtube/v3'

async function yt(path, params, key) {
  const res = await fetch(`${API}/${path}?${new URLSearchParams({ ...params, key })}`)
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data?.error?.message || `YouTube API error ${res.status}`)
  return data
}

export async function fetchRecentVideos(key, channelId, max = 10) {
  const list = await yt('playlistItems', { part: 'contentDetails', playlistId: 'UU' + channelId.slice(2), maxResults: String(max) }, key)
  const ids = (list.items || []).map((i) => i.contentDetails?.videoId).filter(Boolean)
  if (!ids.length) return []
  const vids = await yt('videos', { part: 'snippet,liveStreamingDetails', id: ids.join(',') }, key)
  return (vids.items || []).map((v) => ({
    id: v.id,
    title: v.snippet?.title || '',
    lbc: v.snippet?.liveBroadcastContent || 'none', // 'live' | 'upcoming' | 'none'
    isLive: !!v.liveStreamingDetails,
    start: v.liveStreamingDetails?.actualStartTime || '',
    end: v.liveStreamingDetails?.actualEndTime || '',
    sched: v.liveStreamingDetails?.scheduledStartTime || '',
  }))
}

// Pure function: what should the site show right now?
export function computeState(videos, now = Date.now(), replayHours = 72) {
  const live = videos.find((v) => v.lbc === 'live')
  if (live) return { status: 'live', videoId: live.id, title: live.title }

  const upcoming = videos
    .filter((v) => v.lbc === 'upcoming' && v.sched && now - new Date(v.sched).getTime() < 6 * 3600e3) // ignore stale never-started schedules
    .sort((a, b) => new Date(a.sched) - new Date(b.sched))[0]
  if (upcoming) {
    const soon = new Date(upcoming.sched).getTime() - now <= 15 * 60e3
    return { status: soon ? 'soon' : 'offline', videoId: soon ? upcoming.id : '', title: upcoming.title, nextStreamAt: upcoming.sched, nextTitle: upcoming.title }
  }

  const ended = videos.filter((v) => v.end).sort((a, b) => new Date(b.end) - new Date(a.end))[0]
  if (ended && now - new Date(ended.end).getTime() < replayHours * 3600e3) return { status: 'replay', videoId: ended.id, title: ended.title }
  return { status: 'offline' }
}
