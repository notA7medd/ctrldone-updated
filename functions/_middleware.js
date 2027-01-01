// Refuse only withdrawn URLs, even when the static asset cache holds an older build.
// Keep the route list in sync with public/_routes.json when re-publishing.
const withdrawn = new Set([
  '/refunds', '/refunds/', '/refunds/index.html', '/refunds.html',
  '/security.txt', '/.well-known/security.txt'
]);

export function onRequest({ request, next }) {
  if (!withdrawn.has(new URL(request.url).pathname)) return next();
  return new Response(request.method === 'HEAD' ? null : 'Not found', {
    status: 404,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
      'X-Content-Type-Options': 'nosniff',
      'Strict-Transport-Security': 'max-age=604800'
    }
  });
}
