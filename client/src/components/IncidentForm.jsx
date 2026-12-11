import { useState } from 'react';
import { getErrorMessage, getFieldErrors } from '../api/client.js';
import { SEVERITIES, SEVERITY_HELP, SEVERITY_LABELS } from '../utils/constants.js';
import { validateIncident } from '../utils/validation.js';
import { Alert } from './Feedback.jsx';
import { Field } from './Field.jsx';

const EMPTY = { title: '', description: '', severity: 'SEV3', service: '', assignee: '' };

/**
 * Shared by "Report incident" and "Edit incident".
 * `onSubmit(payload)` should return a promise; server validation errors are shown per field.
 */
export function IncidentForm({ initialValues, users = [], submitLabel, onSubmit, onCancel }) {
  const [values, setValues] = useState({ ...EMPTY, ...initialValues });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const set = (field) => (e) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    // Clear a field's error as soon as the user edits it.
    if (errors[field]) setErrors(({ [field]: _removed, ...rest }) => rest);
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');

    const clientErrors = validateIncident(values);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmit({
        title: values.title.trim(),
        description: values.description.trim(),
        severity: values.severity,
        service: values.service.trim().toLowerCase(),
        assignee: values.assignee || null,
      });
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) setFormError(getErrorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <form className="card form" onSubmit={handleSubmit} noValidate>
      <Alert>{formError}</Alert>

      <Field id="title" label="Title" error={errors.title} hint="What is broken, in one line">
        {(props) => (
          <input
            {...props}
            value={values.title}
            onChange={set('title')}
            placeholder="Checkout API returning 500s"
            maxLength={120}
            autoFocus
          />
        )}
      </Field>

      <div className="form-row">
        <Field
          id="severity"
          label="Severity"
          error={errors.severity}
          hint={SEVERITY_HELP[values.severity]}
        >
          {(props) => (
            <select {...props} value={values.severity} onChange={set('severity')}>
              {SEVERITIES.map((s) => (
                <option key={s} value={s}>
                  {s} · {SEVERITY_LABELS[s]}
                </option>
              ))}
            </select>
          )}
        </Field>

        <Field
          id="service"
          label="Affected service"
          error={errors.service}
          hint="e.g. payments, auth, web"
        >
          {(props) => (
            <input
              {...props}
              value={values.service}
              onChange={set('service')}
              placeholder="payments"
              maxLength={50}
            />
          )}
        </Field>

        <Field id="assignee" label="Assignee" error={errors.assignee}>
          {(props) => (
            <select {...props} value={values.assignee} onChange={set('assignee')}>
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>

      <Field
        id="description"
        label="Description"
        error={errors.description}
        hint="Impact, when it started, what you've noticed so far"
      >
        {(props) => (
          <textarea
            {...props}
            rows={6}
            value={values.description}
            onChange={set('description')}
            maxLength={5000}
          />
        )}
      </Field>

      <div className="form-actions">
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={submitting}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
