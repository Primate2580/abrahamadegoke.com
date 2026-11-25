import { Fragment, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useSite } from '../lib/site.jsx'
import { podcastEmbed, usePageTitle } from '../lib/util'
import Emblem from '../components/Emblem.jsx'
import Arches from '../components/Arches.jsx'
import Reveal from '../components/Reveal.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import HeroImage from '../components/HeroImage.jsx'
import Testimonials from '../components/Testimonials.jsx'
import GivingSection from '../components/GivingSection.jsx'
import BookingCta from '../components/BookingCta.jsx'
import { SeriesStrip, LatestPosts } from '../components/HomeLists.jsx'

function Cta({ to, children, ghost }) {
  const cls = ghost ? 'btn btn-ghost' : 'btn'
  return /^https?:/.test(to) ? <a className={cls} href={to}>{children}</a> : <Link className={cls} to={to}>{children}</Link>
}

function LiveAndPodcast() {
  const { t, live } = useSite()
  const [ep, setEp] = useState(null)
  useEffect(() => { api('/api/episodes').then((r) => setEp(r[0] || null)).catch(() => {}) }, [])
  const embed = ep ? podcastEmbed(ep.embed_url) : ''
  return (
    <section className="section wrap split">
      <Reveal>
        <StatusBadge status={live.status} />
        <h2>{t('home.live.title')}</h2>
        <p>{t('home.live.text')}</p>
        <Cta to="/live">{t('home.live.btn.label')}</Cta>
      </Reveal>
      <Reveal className="card sand">
        <h2>{t('home.podcast.title')}</h2>
        {ep ? (
          <>
            <h3>{ep.title}</h3>
            {embed && <iframe className="embed-audio" src={embed} title={ep.title} loading="lazy" allow="encrypted-media" referrerPolicy="strict-origin-when-cross-origin" />}
            <Cta to="/podcast" ghost>{t('home.podcast.btn.label')}</Cta>
          </>
        ) : <p>{t('podcast.empty')}</p>}
      </Reveal>
    </section>
  )
}

export default function Home() {
  const { t, sections } = useSite()
  const [imgOk, setImgOk] = useState(true)
  usePageTitle(`${t('site.name')} · Bible teacher`, t('home.hero.sub'))
  const blocks = {
    live: <LiveAndPodcast />, series: <SeriesStrip />, posts: <LatestPosts />,
    testimonials: <Testimonials />, giving: <GivingSection />, booking: <BookingCta />,
  }
  return (
    <>
      <section className="hero grain">
        {imgOk && t('home.hero.image') && (
          <div className="hero-photo"><HeroImage id="home" src={t('home.hero.image')} fade="left" onError={() => setImgOk(false)} /></div>
        )}
        <Emblem className="hero-emblem" />
        <div className="wrap hero-copy">
          <h1>{t('home.hero.title')}</h1>
          <p className="lead">{t('home.hero.sub')}</p>
          <div className="btn-row">
            <Cta to={t('home.hero.btn1.link')}>{t('home.hero.btn1.label')}</Cta>
            <Cta to={t('home.hero.btn2.link')} ghost>{t('home.hero.btn2.label')}</Cta>
          </div>
        </div>
        <Arches />
      </section>
      {sections('home').filter((id) => id !== 'hero').map((id) => <Fragment key={id}>{blocks[id]}</Fragment>)}
    </>
  )
}
