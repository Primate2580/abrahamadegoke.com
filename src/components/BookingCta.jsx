import { Link } from 'react-router-dom'
import { useSite } from '../lib/site.jsx'

export default function BookingCta() {
  const { t } = useSite()
  return (
    <section className="section wrap booking-cta">
      <h2>{t('home.booking.title')}</h2>
      <p>{t('home.booking.text')}</p>
      <Link className="btn" to="/book">{t('home.booking.btn')}</Link>
    </section>
  )
}
