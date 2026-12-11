/** Escapes user input so it is matched literally inside a RegExp (prevents regex injection / ReDoS). */
export function escapeRegex(input) {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
