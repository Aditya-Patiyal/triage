import { z } from 'zod';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const idParamSchema = z.object({ id: objectId });

/**
 * Query strings arrive as "" when a filter input is cleared on the client.
 * Treat "" as "not provided" so optional filters don't fail validation.
 */
export const optionalQuery = (schema) =>
  z.preprocess((v) => (v === '' ? undefined : v), schema.optional());
