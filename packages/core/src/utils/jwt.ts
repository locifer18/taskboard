import { generateId } from './id-generator';

const JWT_ALGORITHM = 'HS256';

export function signJWT(payload: Record<string, unknown>, secret: string, expiresIn: number = 24 * 60 * 60): string {
  const header = {
    alg: JWT_ALGORITHM,
    typ: 'JWT',
  };

  const now = Math.floor(Date.now() / 1000);
  const claims = {
    ...payload,
    iat: now,
    exp: now + expiresIn,
  };

  const headerEncoded = Buffer.from(JSON.stringify(header)).toString('base64url');
  const claimsEncoded = Buffer.from(JSON.stringify(claims)).toString('base64url');

  const signature = require('crypto')
    .createHmac('sha256', secret)
    .update(`${headerEncoded}.${claimsEncoded}`)
    .digest('base64url');

  return `${headerEncoded}.${claimsEncoded}.${signature}`;
}

export function verifyJWT(token: string, secret: string): Record<string, unknown> {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid JWT format');
  }

  const [headerEncoded, claimsEncoded, signatureEncoded] = parts;
  const signature = require('crypto')
    .createHmac('sha256', secret)
    .update(`${headerEncoded}.${claimsEncoded}`)
    .digest('base64url');

  if (signature !== signatureEncoded) {
    throw new Error('JWT signature verification failed');
  }

  const claims = JSON.parse(Buffer.from(claimsEncoded, 'base64url').toString());

  if (claims.exp && claims.exp < Math.floor(Date.now() / 1000)) {
    throw new Error('JWT has expired');
  }

  return claims;
}
