import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

/** Issues a signed JWT whose subject is the user's id. */
export function signToken(user) {
  return jwt.sign({ sub: user.id }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

/** Returns the decoded payload, or throws a jsonwebtoken error. */
export function verifyToken(token) {
  return jwt.verify(token, config.jwtSecret);
}
