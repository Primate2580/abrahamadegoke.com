import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { useSite } from '../lib/site.jsx'
import { usePageTitle } from '../lib/util'
import Reveal from '../components/Reveal.jsx'
import HeroImage from '../components/HeroImage.jsx'
import Testimonials from '../components/Testimonials.jsx'
import GivingSection from '../components/GivingSection.jsx'
import BookingCta from '../components/BookingCta.jsx'

export default function About() {
  const { t, sections } = useSite()
  usePageTitle(`${t('about.title')} · ${t('site.name')}`, t('about.lead'))
  const link = t('about.btn.link')
  const paras = t('about.body').split(/\n\s*\n/).filter(Boolean)
  const story = (
    <section className="section wrap about-grid">
      {t('about.image') && <Reveal className="about-photo"><HeroImage id="about" src={t('about.image')} alt={t('site.name')} /></Reveal>}
      <Reveal>
        {paras.map((p, i) => <p key={i}>{p}</p>)}
        {/^https?:/.test(link) ? <a className="btn" href={link}>{t('about.btn.label')}</a> : <Link className="btn" to={link}>{t('about.btn.label')}</Link>}
      </Reveal>
    </section>
  )
  const blocks = { story, testimonials: <Testimonials />, giving: <GivingSection />, booking: <BookingCta /> }
  return (
    <>
      <section className="page-hero grain"><div className="wrap">
        <h1>{t('about.title')}</h1>
        <p className="lead">{t('about.lead')}</p>
      </div></section>
      {sections('about').map((id) => <Fragment key={id}>{blocks[id]}</Fragment>)}
    </>
  )
}
