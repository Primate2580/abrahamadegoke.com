import { useMemo } from 'react'
import { cleanHtml } from '../lib/util'

export default function RichText({ html }) {
  const safe = useMemo(() => cleanHtml(html), [html])
  return <div className="rich" dangerouslySetInnerHTML={{ __html: safe }} />
}
