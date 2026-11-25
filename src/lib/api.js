export async function api(path, opts = {}) {
  const { body, ...rest } = opts
  const res = await fetch(path, {
    credentials: 'same-origin',
    ...rest,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    let msg = 'Something went wrong. Try again.'
    try { msg = (await res.json()).error || msg } catch { /* keep default */ }
    throw new Error(msg)
  }
  const type = res.headers.get('content-type') || ''
  return type.includes('json') ? res.json() : res.text()
}
