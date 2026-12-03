import { startDemo } from './server.mjs';
const demo = await startDemo({port:Number(process.argv[2] || 4173)});
console.log('Oldubitti · yerel Anvil provası\nAlıcı   ' + demo.url);
for (const {id,url} of demo.stores) console.log('Satıcı ' + id + ' ' + url);
let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  await demo.close();
}
process.once('SIGINT',stop);
process.once('SIGTERM',stop);
