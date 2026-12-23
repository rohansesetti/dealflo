// Next.js calls this for every server error (pages, server actions, API routes). We record it for the admin portal.
export async function register() {}

export async function onRequestError(err: unknown, request: { path: string; method: string }, context: { routeType: string; routerKind?: string }) {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const e = err as { message?: string; digest?: string };
  // Redirects and not-found are how pages navigate, not errors.
  if (typeof e?.digest === 'string' && /^NEXT_(REDIRECT|NOT_FOUND|HTTP_ERROR_FALLBACK)/.test(e.digest)) return;
  const { recordError } = await import('./lib/errors');
  await recordError({ message: e?.message ?? String(err), path: request.path, kind: `${context.routeType} (${request.method})`, digest: e?.digest });
}
