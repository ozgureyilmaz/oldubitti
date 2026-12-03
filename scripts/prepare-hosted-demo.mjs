// OpenAI assisted with the hosted Fuji rehearsal flow.
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { hashToken } from '../hosted/auth.js';

const root = new URL('../.oldubitti/hosted/',import.meta.url);
await mkdir(root,{mode:0o700,recursive:true});
const privateFile = (name,data) => writeFile(new URL(name,root),JSON.stringify(data,null,2)+'\n',{mode:0o600,flag:'wx'});
const keys = Object.fromEntries(['AGENT_KEY','SELLER_A_KEY','SELLER_B_KEY'].map(name => [name,generatePrivateKey()]));
const invites = Object.fromEntries(['dot','grokbot','presenter','funding'].map(role => [role,randomBytes(32).toString('hex')]));
const expires = Math.floor(Date.now()/1000) + 24*60*60;
const secrets = {...keys, INVITE_EXPIRES:String(expires)};
for (const [role,token] of Object.entries(invites)) secrets[role.toUpperCase()+'_INVITE_HASH'] = hashToken(token);
const [{address:agent},{address:sellerA},{address:sellerB}] = Object.values(keys).map(privateKeyToAccount);
await privateFile('cloudflare-upload.json',secrets);
await privateFile('invites.json',{...invites,expires});
await privateFile('identities.json',{agent,sellerA,sellerB,expires});
console.log(JSON.stringify({agent,sellerA,sellerB,expires}));
