import { useState } from 'react'
import { api } from '../lib/api'
import { useSite } from '../lib/site.jsx'

export default function NotifyForm() {
  const { t } = useSite()
  const [email, setEmail] = useState('')
  const [state, setState] = useState({ done: false, error: '' })
  const submit = async (e) => {
    e.preventDefault()
    try { await api('/api/subscribe', { method: 'POST', body: { email } }); setState({ done: true, error: '' }); setEmail('') }
    catch (err) { setState({ done: false, error: err.message }) }
  }
  return (
    <form className="notify" onSubmit={submit}>
      <h3>{t('live.notify.title')}</h3>
      {state.done ? <p role="status">{t('live.notify.done')}</p> : (
        <div className="notify-row">
          <label className="sr" htmlFor="notify-email">Email address</label>
          <input id="notify-email" type="email" required placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <button className="btn" type="submit">{t('live.notify.btn')}</button>
        </div>
      )}
      {state.error && <p className="error" role="alert">{state.error}</p>}
    </form>
  )
}
