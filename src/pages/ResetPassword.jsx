import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api/index.js';
import Field from '../components/Field.jsx';
import { MIN_PASSWORD } from '../lib/validation.js';
import { AuthHeader } from './Login.jsx';

/** Opened from a reset link, or the "set your password" link sent after a guest booking. */
export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [password, setPassword] = useState('');
  const [error, setError] = useState();
  const [done, setDone] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (password.length < MIN_PASSWORD) {
      setError(`Use at least ${MIN_PASSWORD} characters.`);
      return;
    }
    try {
      await api.resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(err.message);
    }
  };
  return (
    <div className="app">
      <title>Choose a password — first skill</title>
      <AuthHeader />
      <main className="container auth auth--single">
        <div className="card auth__card">
          <h1 className="card-title">Choose a new password</h1>
          {!token && <p className="notice notice--error">This link is incomplete. Please open the full link from your message, or request a new one.</p>}
          {token && !done && (
            <form onSubmit={submit} noValidate>
              <Field label="New password" type="password" autoComplete="new-password" value={password} error={error} onChange={(e) => setPassword(e.target.value)} />
              <button className="btn btn--navy btn--lg">Save password</button>
            </form>
          )}
          {done && <p className="notice notice--success" role="status">Your password is saved. You can log in now.</p>}
          <Link to="/login?mode=login" className="accent-link">Go to log in →</Link>
        </div>
      </main>
    </div>
  );
}
