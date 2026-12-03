import { createServer } from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { createMerchantCore } from './core.js';
import { renderDashboard } from './dashboard.js';

const fail = (status, message) => Object.assign(new Error(message), { status });

export function createMerchantServer(config) {
  const { sellerId, dbPath, bearerToken, network = 'unspecified' } = config;
  if (!dbPath || !bearerToken || !['local-anvil', 'fuji-target', 'unspecified'].includes(network)) throw new Error('Invalid merchant configuration');
  const db = new DatabaseSync(dbPath);
  let merchant;
  try {
    db.exec('PRAGMA journal_mode=WAL;');
    merchant = createMerchantCore({...config, db});
  } catch (error) {
    db.close();
    throw error;
  }
  const equalSecret = (provided) => {
    const a = Buffer.from(provided || ''); const b = Buffer.from(`Bearer ${bearerToken}`);
    return a.length === b.length && timingSafeEqual(a, b);
  };
  const server = createServer(async (request, response) => {
    const send = (status, payload) => { response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); response.end(JSON.stringify(payload)); };
    if (request.method === 'GET' && request.url === '/') {
      const {stats, quotes} = merchant.stats();
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      response.end(renderDashboard({ sellerId, network, stats, quotes })); return;
    }
    if (request.method !== 'POST') return send(404, { error: 'Not found' });
    if (!equalSecret(request.headers.authorization)) return send(401, { error: 'Unauthorized' });
    try {
      let input = '';
      for await (const part of request) { input += part; if (input.length > 32768) throw fail(413, 'Request too large'); }
      const body = JSON.parse(input);
      send(200, await merchant.handle(request.url, body));
    } catch (error) { send(error.status || (error instanceof SyntaxError ? 400 : 500), { error: error.status ? error.message : 'Request failed' }); }
  });
  server.on('close', () => db.close());
  return server;
}
