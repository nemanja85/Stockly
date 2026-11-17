import jwt from 'jsonwebtoken';

export type AccessTokenPayload = {
  sub: string;
  role: string;
};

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
