const gameOrigin = 'https://ashbourne-manor-dinner.1961920905.workers.dev';

export default {
  fetch(request) {
    const url = new URL(request.url);
    if (url.pathname !== '/' && url.pathname !== '/index.html' && url.pathname !== '/api/rooms' && !/^\/room\/[A-F0-9]{8}$/.test(url.pathname)) {
      return new Response('Not found', { status: 404 });
    }
    const upstream = new URL(url.pathname, gameOrigin);
    if(url.pathname==='/api/rooms'){
      const origin=request.headers.get('Origin');
      if(origin&&origin!==url.origin)return new Response('Forbidden',{status:403});
      const apiRequest=new Request(upstream,request);
      apiRequest.headers.set('Origin',gameOrigin);
      return fetch(apiRequest);
    }
    if (request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
      const origin = request.headers.get('Origin');
      if (origin && origin !== url.origin) return new Response('Forbidden', { status: 403 });
      const upgrade = new Request(upstream, request);
      upgrade.headers.set('Origin', gameOrigin);
      return fetch(upgrade);
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    }
    return fetch(upstream, { method: request.method });
  },
};
