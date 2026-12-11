import { useState } from 'react';
import { getErrorMessage } from '../api/client.js';
import { formatDateTime, timeAgo } from '../utils/format.js';
import { Avatar } from './Avatar.jsx';
import { StatusBadge } from './Badges.jsx';
import { Alert } from './Feedback.jsx';

function TimelineEntry({ entry }) {
  const who = <strong>{entry.author?.name ?? 'Someone'}</strong>;

  let headline;
  if (entry.type === 'created') headline = <>{who} reported the incident</>;
  else if (entry.type === 'status_change')
    headline = (
      <>
        {who} changed status <StatusBadge status={entry.fromStatus} /> →{' '}
        <StatusBadge status={entry.toStatus} />
      </>
    );
  else headline = <>{who} commented</>;

  return (
    <li className={`timeline-entry timeline-${entry.type}`}>
      <Avatar name={entry.author?.name} size={28} />
      <div className="timeline-body">
        <div className="timeline-headline">
          <span>{headline}</span>
          <time dateTime={entry.createdAt} title={formatDateTime(entry.createdAt)}>
            {timeAgo(entry.createdAt)}
          </time>
        </div>
        {entry.message && <p className="timeline-message">{entry.message}</p>}
      </div>
    </li>
  );
}

export function Timeline({ entries, onComment }) {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [posting, setPosting] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!message.trim()) return;
    setPosting(true);
    setError('');
    try {
      await onComment(message.trim());
      setMessage('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPosting(false);
    }
  }

  return (
    <section className="card" aria-labelledby="timeline-heading">
      <h2 id="timeline-heading" className="card-title">
        Timeline
      </h2>
      <ol className="timeline">
        {entries.map((entry) => (
          <TimelineEntry key={entry.id} entry={entry} />
        ))}
      </ol>

      <form className="comment-form" onSubmit={submit}>
        <Alert>{error}</Alert>
        <label htmlFor="comment" className="sr-only">
          Add an update
        </label>
        <textarea
          id="comment"
          rows={2}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Post an update for the team…"
          maxLength={2000}
        />
        <button type="submit" className="btn btn-primary" disabled={posting || !message.trim()}>
          {posting ? 'Posting…' : 'Post update'}
        </button>
      </form>
    </section>
  );
}
