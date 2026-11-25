// Theme presets. Colours are CSS variables applied to <html>; admin edits overrides on top of a preset.
export const presets = {
  sandstone: {
    name: 'Sandstone',
    vars: { '--ink': '#24211F', '--paper': '#F7F1E6', '--sand': '#EADBC4', '--primary': '#C65D3B', '--accent': '#6F7A45', '--radius-btn': '999px', '--radius-card': '22px' },
  },
  ember: {
    name: 'Midnight Ember',
    vars: { '--ink': '#0E1A2B', '--paper': '#F6EFE3', '--sand': '#E6D9C3', '--primary': '#E8672C', '--accent': '#8FA68E', '--radius-btn': '999px', '--radius-card': '22px' },
  },
  aurora: {
    name: 'Aurora',
    vars: { '--ink': '#2A1238', '--paper': '#F7F2FB', '--sand': '#E8DDF3', '--primary': '#7C4DFF', '--accent': '#9FE3C8', '--radius-btn': '999px', '--radius-card': '22px' },
  },
}

export const colorFields = [
  { key: '--ink', label: 'Dark (text, footer)' },
  { key: '--paper', label: 'Page background' },
  { key: '--sand', label: 'Soft surface' },
  { key: '--primary', label: 'Primary (buttons, highlights)' },
  { key: '--accent', label: 'Accent' },
]

export function themeVars(theme) {
  const p = presets[theme?.preset] || presets.sandstone
  return { ...p.vars, ...(theme?.overrides || {}) }
}

export function themeToCss(theme) {
  return Object.entries(themeVars(theme)).map(([k, v]) => `${k}:${v}`).join(';')
}
