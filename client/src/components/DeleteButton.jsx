import { useState } from 'react';
import { getErrorMessage } from '../api/client.js';
import { Alert } from './Feedback.jsx';

export function DeleteButton({ onDelete }) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  async function handleDelete() {
    setDeleting(true);
    try {
      await onDelete();
    } catch (err) {
      setError(getErrorMessage(err));
      setDeleting(false);
    }
  }

  if (!confirming) {
    return (
      <button
        type="button"
        className="btn btn-ghost btn-danger-text"
        onClick={() => setConfirming(true)}
      >
        Delete
      </button>
    );
  }
  return (
    <div className="confirm-inline">
      <Alert>{error}</Alert>
      <span>Delete this incident and its timeline?</span>
      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => setConfirming(false)}
        disabled={deleting}
      >
        Cancel
      </button>
      <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={deleting}>
        {deleting ? 'Deleting…' : 'Yes, delete'}
      </button>
    </div>
  );
}
