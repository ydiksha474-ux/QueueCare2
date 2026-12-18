import { KeyRound, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  { label: 'Demo Patient', email: 'patient@queuecare.demo', role: 'patient' },
  { label: 'Demo Staff', email: 'staff@queuecare.demo', role: 'staff' },
  { label: 'Demo Admin', email: 'admin@queuecare.demo', role: 'admin' },
];

export function AuthPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function routeByRole(role) {
    if (role === 'admin') return '/admin';
    if (role === 'staff') return '/staff';
    return '/patient';
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user =
        mode === 'login'
          ? await login(form.email, form.password)
          : await register(form);
      navigate(routeByRole(user.role));
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function quickDemoLogin(email) {
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, 'Demo@123');
      navigate(routeByRole(user.role));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Demo login failed. Run `npm run seed` in /server first.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{ maxWidth: 460, margin: '24px auto' }} className="stack">
      <div className="card stack">
        <div className="row-between">
          <h2 style={{ margin: 0 }}>
            {mode === 'login' ? 'Sign In to QueueCare' : 'Create Patient Account'}
          </h2>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setError('');
            }}
          >
            {mode === 'login' ? 'Need an account?' : 'Have an account?'}
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="stack">
          {mode === 'register' && (
            <>
              <div>
                <label className="label">Full Name</label>
                <input
                  className="input"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Aarav Sharma"
                />
              </div>
              <div>
                <label className="label">Phone Number</label>
                <input
                  className="input"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="10-digit mobile number"
                />
              </div>
            </>
          )}

          <div>
            <label className="label">Email Address</label>
            <input
              type="email"
              className="input"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="label">Password</label>
            <input
              type="password"
              className="input"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Minimum 6 characters"
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {mode === 'login' ? <KeyRound size={16} /> : <UserPlus size={16} />}
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : 'Register as Patient'}
          </button>
        </form>
      </div>

      <div className="card stack">
        <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
          1-Click Demo Accounts (Password: Demo@123)
        </div>
        <div className="row">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.email}
              type="button"
              className="btn btn-outline btn-sm"
              disabled={submitting}
              onClick={() => quickDemoLogin(acc.email)}
            >
              {acc.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
