import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/response.js';
import { signToken } from '../utils/token.js';

export async function register(req, res) {
  const { name, email, password } = req.valid.body;

  if (await User.exists({ email })) {
    throw ApiError.conflict('An account with this email already exists');
  }

  // A race between two identical sign-ups is still caught by the unique index (409 via errorHandler).
  const user = await User.create({ name, email, password });
  sendSuccess(res, { user, token: signToken(user) }, 201);
}

export async function login(req, res) {
  const { email, password } = req.valid.body;

  const user = await User.findOne({ email }).select('+password');
  // Same message for "no such user" and "wrong password" so attackers can't probe which emails exist.
  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  sendSuccess(res, { user, token: signToken(user) });
}

export async function me(req, res) {
  sendSuccess(res, { user: req.user });
}
