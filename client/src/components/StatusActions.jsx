import { useState } from 'react';
import { getErrorMessage, getFieldErrors } from '../api/client.js';
import { POSTMORTEM_MIN_LENGTH, STATUS_LABELS, TRANSITION_ACTIONS } from '../utils/constants.js';
import { Alert } from './Feedback.jsx';

/**
 * Buttons for the next allowed statuses (as returned by the API).
 * Choosing one opens a small confirm panel: an optional note, and for
 * "resolved" a required postmortem summary.
 */
export function StatusActions({ allowedTransitions, onChangeStatus }) {
  const [target, setTarget] = useState(null);
  const [note, setNote] = useState('');
  const [postmortem, setPostmortem] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const resolving = target === 'resolved';
  const postmortemTooShort = postmortem.trim().length < POSTMORTEM_MIN_LENGTH;

  function open(status) {
    setTarget(status);
    setError('');
  }

  function close() {
    setTarget(null);
    setNote('');
    setPostmortem('');
    setError('');
  }

  async function confirm(e) {
    e.preventDefault();
    if (resolving && postmortemTooShort) {
      setError(`Write a postmortem summary of at least ${POSTMORTEM_MIN_LENGTH} characters.`);
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await onChangeStatus({
        status: target,
        note: note.trim() || undefined,
        postmortem: resolving ? postmortem.trim() : undefined,
      });
      close();
    } catch (err) {
      setError(getFieldErrors(err).postmortem ?? getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (!target) {
    return (
      <div className="status-actions">
        {allowedTransitions.map((status) => (
          <button
            key={status}
            type="button"
            className={`btn ${status === 'resolved' ? 'btn-success' : 'btn-secondary'}`}
            onClick={() => open(status)}
          >
            {TRANSITION_ACTIONS[status]}
          </button>
        ))}
      </div>
    );
  }

  return (
    <form className="status-panel" onSubmit={confirm}>
      <p className="status-panel-title">
        Move to <strong>{STATUS_LABELS[target]}</strong>
      </p>
      <Alert>{error}</Alert>

      {resolving && (
        <div className="field">
          <label htmlFor="postmortem">Postmortem summary (required)</label>
          <textarea
            id="postmortem"
            rows={4}
            value={postmortem}
            onChange={(e) => setPostmortem(e.target.value)}
            placeholder="Root cause, what fixed it, and what will stop it happening again."
            autoFocus
          />
          <p className="field-hint">
            {postmortem.trim().length}/{POSTMORTEM_MIN_LENGTH} characters minimum
          </p>
        </div>
      )}

      <div className="field">
        <label htmlFor="status-note">Note for the timeline (optional)</label>
        <input
          id="status-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={resolving ? 'All metrics back to normal' : 'What are you doing next?'}
          maxLength={1000}
          autoFocus={!resolving}
        />
      </div>

      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={close} disabled={submitting}>
          Cancel
        </button>
        <button
          type="submit"
          className={`btn ${resolving ? 'btn-success' : 'btn-primary'}`}
          disabled={submitting}
        >
          {submitting ? 'Saving…' : TRANSITION_ACTIONS[target]}
        </button>
      </div>
    </form>
  );
}
