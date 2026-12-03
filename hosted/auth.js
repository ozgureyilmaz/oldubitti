import { createHash, timingSafeEqual } from 'node:crypto';

const roles = ['dot','grokbot','presenter','funding'];
const tokenPattern = /^[a-f0-9]{64}$/;
const cookiePattern = /(?:^|;\s*)__Host-oldubitti=([a-f0-9]{64})(?:;|$)/;
export const cookie = (token,age) => '__Host-oldubitti='+token+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age='+age;
export const hashToken = token => createHash('sha256').update(token).digest('hex');

export function auth(token,env) {
  if (typeof token !== 'string' || !tokenPattern.test(token)) return null;
  const expires = Number(env.INVITE_EXPIRES);
  if (!Number.isSafeInteger(expires) || expires <= Math.floor(Date.now()/1000)) return null;
  const digest = Buffer.from(hashToken(token),'hex');
  for (const role of roles) {
    const expected = env[role.toUpperCase()+'_INVITE_HASH'];
    if (typeof expected === 'string' && tokenPattern.test(expected)
        && timingSafeEqual(digest,Buffer.from(expected,'hex'))) {
      return {role,expires,sessionId:digest.toString('hex').slice(0,24)};
    }
  }
  return null;
}

export function getPrincipal(request,env) {
  const bearer = request.headers.get('authorization')?.match(/^Bearer ([a-f0-9]{64})$/i)?.[1];
  return auth(bearer ?? request.headers.get('cookie')?.match(cookiePattern)?.[1],env);
}
