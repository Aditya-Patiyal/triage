import { User } from '../models/User.js';
import { sendSuccess } from '../utils/response.js';

/** Teammates, for the assignee dropdown. */
export async function listUsers(req, res) {
  const users = await User.find({}, 'name email').sort({ name: 1 }).limit(200);
  sendSuccess(res, users);
}
