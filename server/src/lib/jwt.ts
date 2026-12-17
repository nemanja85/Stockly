import jwt from 'jsonwebtoken';

export type AccessTokenPayload = {
  sub: string;
  role: string;
  tokenVersion: number;
};

export type VerifiedAccessToken = {
  sub: string;
  exp: number;
  tokenVersion: number;
}

function getRequiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} environment variable is required.`);
  }

  return value;
}

const accessTokenSecret = getRequiredEnv('JWT_SECRET');
const accessTokenExpiresIn = process.env.JWT_EXPIRES_IN ?? '15m';

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, accessTokenSecret, {
    algorithm: 'HS256',
    expiresIn: accessTokenExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

export function verifyAccessToken(token: string): VerifiedAccessToken {
  const payload = jwt.verify(token, accessTokenSecret, {
    algorithms: ['HS256'],
  });

  if (
    typeof payload === 'string' ||
    typeof payload.sub !== 'string' ||
    payload.sub.length === 0 ||
    typeof payload.exp !== 'number' ||
    !Number.isInteger(payload.tokenVersion) ||
    payload.tokenVersion < 0
  ) {
    throw new Error('Invalid access token payload');
  }

  return {
    sub: payload.sub,
    exp: payload.exp,
    tokenVersion: payload.tokenVersion,
  }
}
