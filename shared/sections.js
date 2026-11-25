// Sections that can be shown, hidden and reordered on each page (Admin > Sections).
export const sectionDefs = {
  home: [
    { id: 'hero', label: 'Hero (top banner)', fixed: true },
    { id: 'live', label: 'Live and podcast' },
    { id: 'series', label: 'Teaching series' },
    { id: 'posts', label: 'Latest articles' },
    { id: 'testimonials', label: 'Testimonials strip' },
    { id: 'giving', label: 'Giving' },
    { id: 'booking', label: 'Invitation to teach' },
  ],
  about: [
    { id: 'story', label: 'Story and photo' },
    { id: 'testimonials', label: 'Testimonials strip' },
    { id: 'giving', label: 'Giving' },
    { id: 'booking', label: 'Invitation to teach' },
  ],
}

// Saved order + visibility merged with the defaults (new sections are added at the end).
export function mergeSections(page, saved) {
  const defs = sectionDefs[page] || []
  const byId = Object.fromEntries(defs.map((d) => [d.id, d]))
  const out = []
  for (const s of Array.isArray(saved) ? saved : []) {
    if (byId[s.id] && !out.some((o) => o.id === s.id)) out.push({ id: s.id, visible: s.visible !== false })
  }
  for (const d of defs) if (!out.some((o) => o.id === d.id)) out.push({ id: d.id, visible: true })
  return [...out.filter((o) => byId[o.id].fixed), ...out.filter((o) => !byId[o.id].fixed)].map((o) => (byId[o.id].fixed ? { ...o, visible: true } : o))
}
export const visibleSections = (page, saved) => mergeSections(page, saved).filter((s) => s.visible).map((s) => s.id)
