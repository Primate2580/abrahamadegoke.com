// Soft arches that rise into a gradient section from the page colour below it.
export default function Arches({ count = 6 }) {
  const w = 1200 / count
  let d = ''
  for (let i = 0; i < count; i++) d += `M${i * w} 120 V84 A${w / 2} 70 0 0 1 ${(i + 1) * w} 84 V120 `
  return (
    <svg className="arches" viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}
