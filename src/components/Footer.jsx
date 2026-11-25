import { Link } from 'react-router-dom'
import { useSite } from '../lib/site.jsx'

export default function Footer() {
  const { t } = useSite()
  const link = t('footer.btn.link')
  const external = /^https?:/.test(link)
  const credit = t('footer.credit')
  const creditLink = t('footer.credit.link')
  return (
    <footer className="site-footer">
      <h2 className="footer-q">{t('footer.question')}</h2>
      {external
        ? <a className="btn" href={link}>{t('footer.btn.label')}</a>
        : <Link className="btn" to={link}>{t('footer.btn.label')}</Link>}
      <div className="footer-base">
        <span>{t('site.name')}. {t('footer.note')}</span>
        <span>© {new Date().getFullYear()}</span>
        {credit && (creditLink
          ? <a className="footer-credit" href={creditLink} target="_blank" rel="noopener noreferrer">{credit}</a>
          : <span className="footer-credit">{credit}</span>)}
      </div>
    </footer>
  )
}
