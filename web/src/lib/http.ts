export async function call<T>(
  url: string,
  data?: unknown,
  method = data === undefined ? "GET" : "POST",
): Promise<T> {
  const r = await fetch(url, {
    method,
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: data === undefined ? undefined : JSON.stringify(data),
    signal: AbortSignal.timeout(12000),
  });
  const result = await r.json();
  if (!r.ok) {
    if (r.status === 401 && location.pathname !== "/login")
      location.replace(new URL("/login", location.origin));
    throw Error(result.error || "Could not complete your request.");
  }
  return result;
}
