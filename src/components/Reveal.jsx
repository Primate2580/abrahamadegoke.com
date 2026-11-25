import { useRef } from 'react'
import { useReveal } from '../lib/util'

export default function Reveal({ as: Tag = 'div', className = '', children, ...rest }) {
  const ref = useRef(null)
  useReveal(ref)
  return <Tag ref={ref} className={`reveal ${className}`} {...rest}>{children}</Tag>
}
