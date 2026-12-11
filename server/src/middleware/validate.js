import { ApiError } from '../utils/ApiError.js';

/**
 * Validates req.params / req.query / req.body against Zod schemas.
 *
 * Parsed (trimmed, coerced, defaulted, unknown-keys-stripped) values are put on
 * `req.valid`. Controllers read from `req.valid` only, so they never see raw,
 * unvalidated input. (In Express 5 `req.query` is read-only, hence a new property.)
 *
 * Usage: router.post('/', validate({ body: createSchema }), controller)
 */
export function validate(schemas) {
  return (req, res, next) => {
    const valid = {};
    const details = [];

    for (const key of ['params', 'query', 'body']) {
      const schema = schemas[key];
      if (!schema) continue;

      const result = schema.safeParse(req[key] ?? {});
      if (result.success) {
        valid[key] = result.data;
      } else {
        for (const issue of result.error.issues) {
          const field = issue.path.join('.') || key;
          // One message per field is enough for a form to display; keep the first.
          if (!details.some((d) => d.field === field)) {
            details.push({ field, message: issue.message });
          }
        }
      }
    }

    if (details.length > 0) {
      return next(ApiError.badRequest('Validation failed', details));
    }

    req.valid = valid;
    next();
  };
}
