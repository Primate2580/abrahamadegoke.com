const LABELS = { live: 'Live now', soon: 'Starting soon', offline: 'Offline', replay: 'Replay' }

export default function StatusBadge({ status }) {
  const s = LABELS[status] ? status : 'offline'
  return <span className={`badge badge-${s}`}><i aria-hidden="true" />{LABELS[s]}</span>
}
