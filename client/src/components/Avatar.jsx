import { initials } from '../utils/format.js';

// Same name -> same colour, so people are recognisable across the app.
const COLORS = ['#5b5bd6', '#0d74ce', '#12a594', '#d6409f', '#e54d2e', '#8e4ec6', '#ad7f58'];

function colorFor(name = '') {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return COLORS[hash % COLORS.length];
}

export function Avatar({ name, size = 24 }) {
  return (
    <span
      className="avatar"
      style={{ width: size, height: size, fontSize: size * 0.42, background: colorFor(name) }}
      title={name}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

/** Avatar + name, or a muted placeholder when nobody is set. */
export function Person({ user, fallback = 'Unassigned' }) {
  if (!user) return <span className="muted">{fallback}</span>;
  return (
    <span className="person">
      <Avatar name={user.name} />
      {user.name}
    </span>
  );
}
