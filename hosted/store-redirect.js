export default {
  fetch(request, env) {
    if (new URL(request.url).pathname === '/' && ['GET','HEAD'].includes(request.method)) {
      return Response.redirect(env.STORE_URL,308);
    }
    return new Response('Bulunamadı', {status:404});
  }
};
