// ─── API client utility for CRM fetch calls ──────────────────────────────────

export const api = {
  get: (url) => fetch(url).then((r) => {
    if (!r.ok) throw new Error(`GET ${url} failed: ${r.status}`);
    return r.json();
  }),
  post: (url, body) => fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).then((r) => {
    if (!r.ok) throw new Error(`POST ${url} failed: ${r.status}`);
    return r.json();
  }),
  patch: (url, body) => fetch(url, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).then((r) => {
    if (!r.ok) throw new Error(`PATCH ${url} failed: ${r.status}`);
    return r.json();
  }),
  del: (url) => fetch(url, { method: 'DELETE' }).then((r) => {
    if (!r.ok) throw new Error(`DELETE ${url} failed: ${r.status}`);
    return r.json();
  }),
};
