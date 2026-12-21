import { useState } from 'react';
import { api } from '../../api/index.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import Async from '../../components/Async.jsx';
import Dialog from '../../components/Dialog.jsx';
import Field from '../../components/Field.jsx';
import { AGES, RELATIONSHIPS, SELF } from '../../content/labels.js';
import { useAsync } from '../../lib/useAsync.js';
import { MIN_PASSWORD, isEmail, isMobile } from '../../lib/validation.js';
import { useAccount } from './AccountLayout.jsx';

const CHANNELS = [
  ['sms', 'SMS', 'Session reminders a day before and 2 hours before'],
  ['whatsapp', 'WhatsApp', 'Reminders, online session links and notes alerts'],
  ['email', 'Email', 'Receipts, notes and monthly progress summaries'],
];

/** Dialog with a form. `validate` returns { field: message }; `onSave` may throw an ApiError. */
function FormDialog({ title, initial, validate, onSave, onClose, saveLabel = 'Save changes', children }) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const field = (name) => ({ value: values[name], error: errors[name], onChange: (e) => setValues({ ...values, [name]: e.target.value }) });
  const submit = async (e) => {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await onSave(values);
      onClose();
    } catch (err) {
      setErrors({ form: err.message });
      setBusy(false);
    }
  };
  return (
    <Dialog title={title} onClose={onClose}>
      <form className="stack" style={{ gap: 16 }} onSubmit={submit} noValidate>
        {children(field)}
        {errors.form && <p className="notice notice--error" role="alert">{errors.form}</p>}
        <button className="btn btn--navy btn--lg" disabled={busy}>{busy ? 'Saving…' : saveLabel}</button>
      </form>
    </Dialog>
  );
}

function EditChild({ child, onSaved, onClose }) {
  return (
    <FormDialog
      title={`Edit ${child.firstName}’s details`}
      initial={{ firstName: child.firstName, age: child.age, school: child.school, description: child.description }}
      validate={(v) => (v.firstName.trim() ? {} : { firstName: 'Enter a name.' })}
      onSave={async (v) => {
        await api.updateChild(child.id, { ...v, firstName: v.firstName.trim(), age: Number(v.age) });
        onSaved();
      }}
      onClose={onClose}
    >
      {(field) => (
        <>
          <Field label="First name" maxLength={60} {...field('firstName')} />
          <Field label="Age" as="select" {...field('age')}>{AGES.map((a) => <option key={a} value={a}>{a} years</option>)}</Field>
          <Field label="School / class" maxLength={120} {...field('school')} />
          <Field label="Your concerns" as="textarea" rows={4} maxLength={4000} {...field('description')} />
        </>
      )}
    </FormDialog>
  );
}

function EditParent({ user, onSaved, onClose }) {
  return (
    <FormDialog
      title="Edit parent details"
      initial={{
        fullName: user.fullName, relationship: user.relationship || RELATIONSHIPS[0], mobile: user.mobile, email: user.email,
        secondName: user.secondParent?.fullName ?? '', secondRelationship: user.secondParent?.relationship ?? RELATIONSHIPS[1],
      }}
      validate={(v) => {
        const errors = {};
        if (!v.fullName.trim()) errors.fullName = 'Enter your name.';
        if (v.mobile && !isMobile(v.mobile)) errors.mobile = 'Enter a 10-digit Indian mobile number.';
        if (v.email && !isEmail(v.email)) errors.email = 'Enter a valid email address.';
        if (!v.mobile && !v.email) errors.mobile = 'Keep at least a mobile number or an email.';
        return errors;
      }}
      onSave={async ({ secondName, secondRelationship, ...v }) => {
        const second = secondName.trim();
        onSaved(await api.updateMe({ ...v, fullName: v.fullName.trim(), secondParent: second ? { fullName: second, relationship: secondRelationship } : null }));
      }}
      onClose={onClose}
    >
      {(field) => (
        <>
          <Field label="Full name" autoComplete="name" {...field('fullName')} />
          <Field label="Relationship to child" as="select" {...field('relationship')}>{[...RELATIONSHIPS, SELF].map((r) => <option key={r}>{r}</option>)}</Field>
          <Field label="Mobile number" type="tel" autoComplete="tel" {...field('mobile')} />
          <Field label="Email" type="email" autoComplete="email" {...field('email')} />
          <Field label="Second parent (optional)" {...field('secondName')} />
          <Field label="Second parent’s relationship" as="select" {...field('secondRelationship')}>{RELATIONSHIPS.map((r) => <option key={r}>{r}</option>)}</Field>
        </>
      )}
    </FormDialog>
  );
}

function ChangePassword({ onSaved, onClose }) {
  return (
    <FormDialog
      title="Change password"
      saveLabel="Change password"
      initial={{ currentPassword: '', newPassword: '' }}
      validate={(v) => {
        const errors = {};
        if (!v.currentPassword) errors.currentPassword = 'Enter your current password.';
        if (v.newPassword.length < MIN_PASSWORD) errors.newPassword = `Use at least ${MIN_PASSWORD} characters.`;
        return errors;
      }}
      onSave={async (v) => {
        await api.changePassword(v);
        onSaved();
      }}
      onClose={onClose}
    >
      {(field) => (
        <>
          <Field label="Current password" type="password" autoComplete="current-password" {...field('currentPassword')} />
          <Field label="New password" type="password" autoComplete="new-password" {...field('newPassword')} />
        </>
      )}
    </FormDialog>
  );
}

function ChildCard() {
  const { child, reloadChildren } = useAccount();
  const [editing, setEditing] = useState(false);
  const state = useAsync(() => api.child(child.id), [child.id]);
  return (
    <Async state={state}>
      {(c) => (
        <section className="card card--flat" style={{ gap: 16 }}>
          <div className="row row--between"><h2 className="card-title">About {c.firstName}</h2><button className="btn btn--line" aria-label={`Edit ${c.firstName}’s details`} onClick={() => setEditing(true)}>Edit</button></div>
          <dl className="facts">
            <div><dt>Age</dt><dd>{c.age} years</dd></div>
            <div><dt>School / class</dt><dd>{c.school || 'Not added'}</dd></div>
            <div><dt>Psychologist</dt><dd>{c.psychologist.name}</dd></div>
          </dl>
          <div className="ruled stack stack--sm">
            <p className="tiny faint">Concerns you shared · going on for {c.duration}</p>
            <div className="pills"><span className="tag tag--navy">{c.program.name}</span>{c.signs.map((s) => <span key={s} className="tag tag--peach">{s}</span>)}</div>
            {c.description && <p className="text" style={{ color: 'var(--ink)', whiteSpace: 'pre-line' }}>{c.description}</p>}
          </div>
          {editing && <EditChild child={c} onClose={() => setEditing(false)} onSaved={() => { state.reload(); reloadChildren(); }} />}
        </section>
      )}
    </Async>
  );
}

function Reminders() {
  const { user, setUser } = useAuth();
  const [error, setError] = useState(null);
  const toggle = async (key) => {
    const previous = user.notifications;
    const change = { [key]: !previous[key] };
    setError(null);
    setUser({ ...user, notifications: { ...previous, ...change } });
    try {
      await api.updateNotifications(change);
    } catch (e) {
      setUser({ ...user, notifications: previous });
      setError(e.message);
    }
  };
  return (
    <section className="card card--flat" style={{ gap: 4 }}>
      <h2 className="card-title" style={{ marginBottom: 10 }}>Reminders</h2>
      {error && <p className="notice notice--error" role="alert">{error}</p>}
      {CHANNELS.map(([key, label, sub]) => (
        <div key={key} className="list-row list-row--tight">
          <span className="list-row__text"><strong>{label}</strong><span>{sub}</span></span>
          <button className="switch" role="switch" aria-checked={user.notifications[key]} aria-label={`${label} reminders`} onClick={() => toggle(key)} />
        </div>
      ))}
    </section>
  );
}

export default function ProfileTab() {
  const { child } = useAccount();
  const { user, setUser, logout } = useAuth();
  const [dialog, setDialog] = useState(null);
  const [message, setMessage] = useState(null);
  const close = () => setDialog(null);
  const signOut = async () => {
    try {
      await logout();
    } catch (e) {
      setMessage({ kind: 'error', text: e.message });
    }
  };
  return (
    <div className="stack">
      {child && <ChildCard />}
      <section className="card card--flat" style={{ gap: 16 }}>
        <div className="row row--between"><h2 className="card-title">Parent details</h2><button className="btn btn--line" aria-label="Edit parent details" onClick={() => setDialog('parent')}>Edit</button></div>
        <dl className="facts">
          <div><dt>Name</dt><dd>{user.fullName}{user.relationship && ` (${user.relationship})`}</dd></div>
          <div><dt>Mobile</dt><dd>{user.mobile || 'Not added'}</dd></div>
          <div><dt>Email</dt><dd>{user.email || 'Not added'}</dd></div>
          <div><dt>Second parent</dt><dd>{user.secondParent ? `${user.secondParent.fullName} (${user.secondParent.relationship})` : 'Not added'}</dd></div>
        </dl>
      </section>
      <Reminders />
      <div className="row" style={{ gap: 10 }}>
        <button className="btn btn--line" style={{ minHeight: 44 }} onClick={() => setDialog('password')}>Change password</button>
        <button className="btn btn--line" style={{ minHeight: 44 }} onClick={signOut}>Log out</button>
      </div>
      {message && <p className={`notice notice--${message.kind}`} role="status">{message.text}</p>}
      {dialog === 'parent' && <EditParent user={user} onSaved={setUser} onClose={close} />}
      {dialog === 'password' && <ChangePassword onSaved={() => setMessage({ kind: 'success', text: 'Your password has been changed.' })} onClose={close} />}
    </div>
  );
}
