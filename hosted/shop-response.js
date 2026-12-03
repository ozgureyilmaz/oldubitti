const zeros = {accepted:0, rejected:0, expired:0, unverified:0, paidPending:0, delivered:0, verifiedNet:0, deliveredNet:0};

export async function shopResponse(request, env, renderDashboard) {
  const {pathname} = new URL(request.url);
  if (pathname !== '/' || !['GET', 'HEAD'].includes(request.method)) return new Response('Bulunamadı', {status:404});
  const stats = env.BUYER ? await env.BUYER.fetch('https://buyer.internal/api/seller-stats/' + env.SELLER_ID).catch(() => null) : null;
  const result = stats?.ok ? await stats.json() : null;
  return new Response(request.method === 'HEAD' ? null : renderDashboard({
    sellerId:env.SELLER_ID, network:'fuji', stats:result?.stats ?? zeros, quotes:result?.quotes ?? 0,
    statsAvailable:!env.BUYER || !!result,
    checkoutUrl:'https://oldubitti.solodot.io/?preset=esim'
  }), {headers:{
    'content-type':'text/html; charset=utf-8',
    'cache-control':'no-store',
    'x-content-type-options':'nosniff',
    'content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'"
  }});
}
