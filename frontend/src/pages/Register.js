import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authApi } from '../api';
import { useAuth } from '../context/AuthContext';

const Register = () => {
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', address: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await authApi.register(form);
      login(
        { id: data.userId, name: data.name, email: data.email, role: data.role, customerProfileId: data.customerProfileId },
        data.token
      );
      toast.success(`Welcome, ${data.name}!`);
      navigate('/customer');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const f = (k) => ({ value: form[k], onChange: e => setForm({ ...form, [k]: e.target.value }) });

  return (
    <div className="auth-page">
      {/* Left brand panel */}
      <div className="auth-panel">
        <div className="auth-panel-logo">
          <div className="auth-panel-logo-icon">VP</div>
          <h2>VehicleParts</h2>
        </div>
        <h1>Your vehicle parts, all in one place</h1>
        <p>Register as a customer to browse parts, track your service history, and manage your vehicles.</p>
        <div className="auth-feature-list">
          {[
            'Register and manage multiple vehicles',
            'Browse and request specific parts',
            'Track your purchase & service history',
            'Book service appointments online',
          ].map(feat => (
            <div className="auth-feature" key={feat}>
              <div className="auth-feature-dot" />
              <span>{feat}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right form area */}
      <div className="auth-form-area">
        <div className="auth-card" style={{ maxWidth: 480 }}>
          <div className="auth-card-header">
            <h2>Create account</h2>
            <p>Fill in your details to get started</p>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input className="form-input" type="text" required placeholder="John Doe" {...f('name')} />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input className="form-input" type="email" required placeholder="you@example.com" {...f('email')} />
              </div>
              <div className="form-group">
                <label className="form-label">Password *</label>
                <input className="form-input" type="password" required minLength={6} placeholder="Min. 6 characters" {...f('password')} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" type="tel" placeholder="+1 234 567 8900" {...f('phone')} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Address</label>
              <input className="form-input" type="text" placeholder="123 Main St, City" {...f('address')} />
            </div>

            <button
              type="submit"
              className="btn btn-primary w-full"
              disabled={loading}
              style={{ marginTop: 8, padding: '11px', justifyContent: 'center' }}
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <hr className="auth-divider" />

          <div className="auth-footer">
            Already have an account?{' '}
            <Link to="/login">Sign in instead</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
