import { useSite } from '../lib/site.jsx'

export default function GivingSection({ force }) {
  const { t, giving } = useSite()
  if (!giving?.on && !force) return null
  return (
    <section className="section wrap giving">
      <div className="card sand">
        <h2>{t('give.title')}</h2>
        <p>{t('give.text')}</p>
        {giving?.link && <a className="btn" href={giving.link} target="_blank" rel="noopener noreferrer">{t('give.btn.label')}</a>}
        {giving?.bank && (
          <div className="bank">
            <h3>{t('give.bank.title')}</h3>
            <pre>{giving.bank}</pre>
          </div>
        )}
      </div>
    </section>
  )
}
