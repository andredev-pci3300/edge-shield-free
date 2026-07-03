export function json(data, init = {}) {
  const headers = new Headers(init.headers || {});
  headers.set("content-type", "application/json; charset=utf-8");
  return new Response(JSON.stringify(data, null, 2), { ...init, headers });
}

export function noStore(headers = new Headers()) {
  headers.set("cache-control", "no-store, max-age=0");
  return headers;
}

export function redirect(path, status = 302) {
  return new Response(null, {
    status,
    headers: noStore(new Headers({ location: path }))
  });
}
