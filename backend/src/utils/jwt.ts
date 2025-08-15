import dotenv from "dotenv";
import jwt from "jsonwebtoken";

dotenv.config();

export interface JWTPayload {
  id: number;
  email: string;
  role: string;
  fullName: string;
}

// Read & validate the secret once at module load
const getJWTSecret = (): jwt.Secret => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set');
  }
  return secret;
};

const JWT_SECRET: jwt.Secret = getJWTSecret();

/**
 * Sign a JWT with correct typing for jsonwebtoken v9.
 * Note: expiresIn must be typed as SignOptions['expiresIn'] to satisfy TS.
 */
export const signJWT = (
  payload: JWTPayload,
  expiresIn: jwt.SignOptions['expiresIn'] = '4h'
): string => {
  const options: jwt.SignOptions = { expiresIn };
  return jwt.sign(payload, JWT_SECRET, options);
};

/**
 * Verify a JWT and return the payload as JWTPayload.
 */
export const verifyJWT = (token: string): JWTPayload => {
  const decoded = jwt.verify(token, JWT_SECRET);
  // Our tokens are always objects with our fields, not strings,
  // so a plain cast is fine here.
  return decoded as JWTPayload;
};
