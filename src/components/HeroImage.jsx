import { useSite } from '../lib/site.jsx'

export const heroDefaults = {
  zoom: 100, x: 0, y: 0, rotate: 0, flipH: false, flipV: false,
  brightness: 100, contrast: 100, saturate: 100, warmth: 0, hue: 0, gray: 0, sharp: 0, blur: 0, opacity: 100, soft: 0,
}

// A photo with the editable adjustments from Admin > Hero photos. `settings` lets the editor preview unsaved changes.
export default function HeroImage({ id, src, settings, fade, alt = '', onError }) {
  const { heroes } = useSite()
  const s = { ...heroDefaults, ...(settings || heroes?.[id] || {}) }
  const fid = `sharpen-${id}`
  const k = (s.sharp / 100) * 0.8
  const filter = [
    s.sharp > 0 ? `url(#${fid})` : '', `brightness(${s.brightness}%)`, `contrast(${s.contrast}%)`, `saturate(${s.saturate}%)`,
    `hue-rotate(${s.hue}deg)`, `grayscale(${s.gray}%)`, s.blur > 0 ? `blur(${s.blur}px)` : '',
  ].filter(Boolean).join(' ')
  const transform = `translate(${s.x}%, ${s.y}%) rotate(${s.rotate}deg) scale(${s.zoom / 100}) scale(${s.flipH ? -1 : 1}, ${s.flipV ? -1 : 1})`

  const layers = []
  if (fade === 'left') layers.push('linear-gradient(to right, transparent 0, #000 45%)')
  if (s.soft > 0) layers.push(`radial-gradient(ellipse closest-side at center, #000 ${Math.max(10, 100 - s.soft * 1.4)}%, transparent 100%)`)
  const mask = layers.join(', ')
  const wrap = mask ? { WebkitMaskImage: mask, maskImage: mask, WebkitMaskComposite: 'source-in', maskComposite: 'intersect' } : undefined
  const warm = Math.abs(s.warmth) > 0 && { background: s.warmth > 0 ? '#ff9d3c' : '#4a90ff', opacity: Math.min(0.8, (Math.abs(s.warmth) / 100) * 0.9) }

  return (
    <div className="himg" style={wrap}>
      <img src={src} alt={alt} style={{ transform, filter, opacity: s.opacity / 100 }} onError={onError} />
      {warm && <div className="himg-warm" style={warm} aria-hidden="true" />}
      {s.sharp > 0 && (
        <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
          <filter id={fid}><feConvolveMatrix order="3" preserveAlpha="true" kernelMatrix={`0 ${-k} 0 ${-k} ${1 + 4 * k} ${-k} 0 ${-k} 0`} /></filter>
        </svg>
      )}
    </div>
  )
}
