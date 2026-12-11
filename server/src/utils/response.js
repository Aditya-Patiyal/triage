/**
 * Every successful response has the same envelope:
 *   { success: true, data, meta? }
 * Errors (see middleware/errorHandler.js) use:
 *   { success: false, error: { message, details? } }
 */
export function sendSuccess(res, data, statusCode = 200, meta) {
  const body = { success: true, data };
  if (meta) body.meta = meta;
  return res.status(statusCode).json(body);
}
