import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api/index.js';
import { useAuth } from '../auth/AuthContext.jsx';
import Field from '../components/Field.jsx';
import { PolicyLink } from '../components/Footer.jsx';
import { Logo } from '../components/Header.jsx';
import { IconTile } from '../components/Icon.jsx';
import PhotoSlot from '../components/PhotoSlot.jsx';
import { site } from '../config/site.js';
import { MIN_PASSWORD, isEmail, isMobile, safeNext } from '../lib/validation.js';

const BENEFITS = [
  ['calendar', 'Add each child and see all their upcoming sessions'],
  ['note', 'Progress updates and parent-counselling notes'],
  ['card', 'Receipts, package balance and easy rescheduling'],
];
const identifierError = (v) => (isEmail(v) || isMobile(v) ? undefined : 'Enter a valid mobile number or email.');

export function AuthHeader() {
  return (
    <header className="container header"><Logo /><Link to="/" style={{ fontSize: 15 }}>← Back to site</Link></header>
  );
}

function ForgotPassword({ onBack }) {
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState();
  const [sent, setSent] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    const invalid = identifierError(identifier);
    setError(invalid);
    if (invalid) return;
    try {
      await api.forgotPassword(identifier.trim());
      setSent(true);
    } catch (err) {
      setError(err.message);
    }
  };
  return (
    <>
      <div className="stack stack--sm">
        <h2 className="card-title">Reset your password</h2>
        <p className="text muted">We’ll send you a link to choose a new one.</p>
      </div>
      {sent ? (
        <p className="notice notice--success" role="status">If an account matches those details, a reset link is on its way. Please check your messages and email.</p>
      ) : (
        <form onSubmit={submit} noValidate>
          <Field label="Mobile number or email" autoComplete="username" placeholder="+91 or you@example.com" value={identifier} error={error} onChange={(e) => setIdentifier(e.target.value)} />
          <button className="btn btn--navy btn--lg">Send reset link</button>
        </form>
      )}
      <button className="link-button accent-link" onClick={onBack}>← Back to log in</button>
    </>
  );
}

function AccountForm({ mode, onForgot, next }) {
  const { login, signup, setUser } = useAuth();
  const navigate = useNavigate();
  const isSignup = mode === 'signup';
  const [values, setValues] = useState({ fullName: '', identifier: '', password: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const field = (name) => ({ value: values[name], error: errors[name], onChange: (e) => setValues({ ...values, [name]: e.target.value }) });

  const submit = async (e) => {
    e.preventDefault();
    const found = {
      fullName: isSignup && !values.fullName.trim() ? 'Enter your name.' : undefined,
      identifier: identifierError(values.identifier),
      password: !values.password ? 'Enter your password.' : isSignup && values.password.length < MIN_PASSWORD ? `Use at least ${MIN_PASSWORD} characters.` : undefined,
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;
    setBusy(true);
    try {
      const identifier = values.identifier.trim();
      if (isSignup) await signup({ fullName: values.fullName.trim(), identifier, password: values.password });
      else await login({ identifier, password: values.password });
      navigate(next, { replace: true });
    } catch (err) {
      setErrors({ form: err.message });
      setBusy(false);
    }
  };
  const google = async () => {
    const url = api.googleUrl(next);
    if (url) {
      window.location.assign(url);
      return;
    }
    setUser(await api.login({ identifier: 'priya@example.com' })); // sample mode
    navigate(next, { replace: true });
  };

  return (
    <>
      <form onSubmit={submit} noValidate>
        {isSignup && <Field label="Parent’s full name" autoComplete="name" placeholder="Your name" {...field('fullName')} />}
        <Field label="Mobile number or email" autoComplete="username" placeholder="+91 or you@example.com" {...field('identifier')} />
        <Field label="Password" type="password" autoComplete={isSignup ? 'new-password' : 'current-password'} placeholder="••••••••" {...field('password')} />
        {!isSignup && <button type="button" className="link-button small" style={{ color: 'var(--orange-text)', alignSelf: 'flex-end' }} onClick={onForgot}>Forgot password?</button>}
        {errors.form && <p className="notice notice--error" role="alert">{errors.form}</p>}
        <button className="btn btn--navy btn--lg" disabled={busy}>{busy ? 'Please wait…' : isSignup ? `Create account & book for ₹${site.firstSessionPrice}` : 'Log in'}</button>
      </form>
      <div className="or">or</div>
      <button className="btn btn--line" style={{ minHeight: 48, fontSize: 15 }} onClick={google}>Continue with Google</button>
      {isSignup && <p className="tiny faint" style={{ lineHeight: 1.5 }}>Aged 18–25? You can create your own account. By continuing you agree to our <PolicyLink policy="terms" /> and <PolicyLink policy="privacy" />.</p>}
    </>
  );
}

export default function Login() {
  const { user, ready } = useAuth();
  const [params] = useSearchParams();
  const [mode, setMode] = useState(params.get('mode') === 'login' ? 'login' : 'signup');
  const next = safeNext(params.get('next'), mode === 'signup' ? '/book' : '/account');
  if (ready && user) return <Navigate to={next} replace />;
  return (
    <div className="app">
      <title>Parent sign up or log in — first skill</title>
      <AuthHeader />
      <main className="container auth">
        <div className="auth__copy stack">
          <PhotoSlot label="Photo of a parent and child" />
          <h1>One account for your whole family.</h1>
          <p className="lead" style={{ maxWidth: 480 }}>Manage your children’s sessions, packages and payments in one place — and stay in step with their progress.</p>
          <ul className="plain stack" style={{ gap: 12, color: 'var(--ink)' }}>
            {BENEFITS.map(([icon, text]) => <li key={icon} className="row" style={{ flexWrap: 'nowrap' }}><IconTile name={icon} tint="#FFF1EA" color="#C2380F" size={36} iconSize={18} radius={10} />{text}</li>)}
          </ul>
        </div>
        <div className="card auth__card">
          {mode === 'forgot' ? <ForgotPassword onBack={() => setMode('login')} /> : (
            <>
              <div className="auth__tabs" role="group" aria-label="Account">
                <button aria-pressed={mode === 'signup'} onClick={() => setMode('signup')}>Create parent account</button>
                <button aria-pressed={mode === 'login'} onClick={() => setMode('login')}>Log in</button>
              </div>
              <AccountForm key={mode} mode={mode} next={next} onForgot={() => setMode('forgot')} />
            </>
          )}
        </div>
      </main>
    </div>
  );
}
