import { useSite } from '../lib/site.jsx'
import { usePageTitle } from '../lib/util'
import GivingSection from '../components/GivingSection.jsx'

export default function Give() {
  const { t, giving } = useSite()
  usePageTitle(`${t('give.title')} · ${t('site.name')}`, t('give.text'))
  return (
    <>
      <section className="page-hero grain"><div className="wrap">
        <h1>{t('give.title')}</h1>
        <p className="lead">{giving?.on ? t('give.text') : t('give.off')}</p>
      </div></section>
      {giving?.on && <GivingSection />}
    </>
  )
}
