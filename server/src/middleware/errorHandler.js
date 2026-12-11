import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';
import { config } from '../config/env.js';

/**
 * Central error handler. Converts known error types into clean JSON responses
 * so controllers can simply `throw` and never format errors themselves.
 * Express 5 forwards errors thrown in async handlers here automatically.
 */
// eslint-disable-next-line no-unused-vars -- Express identifies error handlers by their 4 arguments
export function errorHandler(err, req, res, next) {
  let statusCode = 500;
  let message = 'Something went wrong. Please try again later.';
  let details;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    details = err.details;
  } else if (err instanceof mongoose.Error.CastError) {
    // e.g. /api/incidents/not-a-valid-id
    statusCode = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err?.code === 11000) {
    // MongoDB duplicate key (unique index)
    statusCode = 409;
    const field = Object.keys(err.keyValue ?? {})[0] ?? 'value';
    message = `An account with this ${field} already exists`;
  } else if (err?.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Request body is not valid JSON';
  } else if (err?.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request body is too large';
  }

  if (statusCode >= 500 && !config.isTest) {
    console.error(err);
  }

  const error = { message };
  if (details) error.details = details;
  // Help debugging locally without leaking internals in production.
  if (statusCode >= 500 && !config.isProduction && err?.message) error.debug = err.message;

  res.status(statusCode).json({ success: false, error });
}
