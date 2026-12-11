/**
 * Shared JSON transform for all models: exposes `id` instead of `_id`,
 * and drops `__v` and `password` so they can never leak into an API response.
 */
export const toJSONOptions = {
  versionKey: false,
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.password;
    return ret;
  },
};
