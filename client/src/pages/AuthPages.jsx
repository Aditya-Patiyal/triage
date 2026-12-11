import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getErrorMessage, getFieldErrors } from '../api/client.js';
import { useAuth } from '../context/useAuth.js';
import { Alert } from '../components/Feedback.jsx';
import { Field } from '../components/Field.jsx';
import { Logo } from '../components/Layout.jsx';
import { validateLogin, validateRegister } from '../utils/validation.js';

function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="auth-page">
      <div className="auth-card card">
        <Logo />
        <h1>{title}</h1>
        <p className="muted">{subtitle}</p>
        {children}
        <p className="auth-footer">{footer}</p>
      </div>
    </div>
  );
}

/** Shared state + submit logic for both auth forms. */
function useAuthForm(initial, validate, submit) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const bind = (field) => ({
    value: values[field],
    onChange: (e) => setValues((v) => ({ ...v, [field]: e.target.value })),
  });

  async function onSubmit(e) {
    e.preventDefault();
    setFormError('');
    const clientErrors = validate(values);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) return;

    setSubmitting(true);
    try {
      await submit(values);
      // Return to the page the user originally asked for, if any.
      navigate(location.state?.from?.pathname ?? '/', { replace: true });
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) setFormError(getErrorMessage(err));
      setSubmitting(false);
    }
  }

  return { bind, errors, formError, submitting, onSubmit };
}

export function LoginPage() {
  const { login } = useAuth();
  const { bind, errors, formError, submitting, onSubmit } = useAuthForm(
    { email: '', password: '' },
    validateLogin,
    ({ email, password }) => login({ email: email.trim(), password }),
  );

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to see what's on fire."
      footer={
        <>
          New here? <Link to="/register">Create an account</Link>
        </>
      }
    >
      <form className="form" onSubmit={onSubmit} noValidate>
        <Alert>{formError}</Alert>
        <Field id="email" label="Email" error={errors.email}>
          {(p) => <input {...p} type="email" autoComplete="email" autoFocus {...bind('email')} />}
        </Field>
        <Field id="password" label="Password" error={errors.password}>
          {(p) => (
            <input {...p} type="password" autoComplete="current-password" {...bind('password')} />
          )}
        </Field>
        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const { bind, errors, formError, submitting, onSubmit } = useAuthForm(
    { name: '', email: '', password: '' },
    validateRegister,
    ({ name, email, password }) => register({ name: name.trim(), email: email.trim(), password }),
  );

  return (
    <AuthShell
      title="Create your account"
      subtitle="Track incidents from first alert to postmortem."
      footer={
        <>
          Already have an account? <Link to="/login">Log in</Link>
        </>
      }
    >
      <form className="form" onSubmit={onSubmit} noValidate>
        <Alert>{formError}</Alert>
        <Field id="name" label="Name" error={errors.name}>
          {(p) => <input {...p} autoComplete="name" autoFocus {...bind('name')} />}
        </Field>
        <Field id="email" label="Email" error={errors.email}>
          {(p) => <input {...p} type="email" autoComplete="email" {...bind('email')} />}
        </Field>
        <Field id="password" label="Password" error={errors.password} hint="At least 8 characters">
          {(p) => (
            <input {...p} type="password" autoComplete="new-password" {...bind('password')} />
          )}
        </Field>
        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  );
}
