import { useState } from 'react';
import toast from 'react-hot-toast';
import { customersApi, vehiclesApi } from '../../api';
import Sidebar from '../../components/Sidebar';

const emptyForm = {
  name: '', email: '', password: '', phone: '', address: '',
  make: '', model: '', year: new Date().getFullYear(), vehicleNumber: '', vehicleType: 'Car', color: '', engineType: '',
};

const CustomerRegistration = () => {
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(null);

  const f = (k) => ({ value: form[k], onChange: e => setForm({ ...form, [k]: e.target.value }) });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data: customer } = await customersApi.register({
        name: form.name, email: form.email, password: form.password,
        phone: form.phone || null, address: form.address || null,
      });

      if (form.make && form.model && form.vehicleNumber) {
        await vehiclesApi.add(customer.id, {
          make: form.make, model: form.model, year: parseInt(form.year),
          vehicleNumber: form.vehicleNumber, vehicleType: form.vehicleType,
          color: form.color || null, engineType: form.engineType || null,
        });
      }

      toast.success(`${customer.name} registered successfully!`);
      setDone(customer);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally { setLoading(false); }
  };

  const reset = () => { setForm(emptyForm); setDone(null); };

  if (done) {
    return (
      <div className="layout">
        <Sidebar />
        <div className="main-content">
          <div className="header"><h1>Register Customer</h1></div>
          <div className="card" style={{ textAlign: 'center', padding: 48 }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>✓</div>
            <h2 style={{ color: 'var(--success)', marginBottom: 8 }}>Customer Registered!</h2>
            <p className="text-muted" style={{ marginBottom: 24 }}>
              <strong>{done.name}</strong> can now log in with their email and password.
            </p>
            <button className="btn btn-primary" onClick={reset}>Register Another Customer</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="layout">
      <Sidebar />
      <div className="main-content">
        <div className="header"><h1>Register Customer</h1></div>

        <form onSubmit={handleSubmit}>
          <div className="card">
            <div className="card-title">Customer Information</div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input className="form-input" required {...f('name')} />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input className="form-input" type="email" required {...f('email')} />
              </div>
              <div className="form-group">
                <label className="form-label">Password *</label>
                <input className="form-input" type="password" required minLength={6} placeholder="Min 6 characters" {...f('password')} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" type="tel" {...f('phone')} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Address</label>
              <input className="form-input" {...f('address')} />
            </div>
          </div>

          <div className="card">
            <div className="card-title">Vehicle Details <span className="text-muted" style={{ fontWeight: 400, fontSize: 12 }}>(optional)</span></div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Make</label>
                <input className="form-input" placeholder="e.g. Toyota" {...f('make')} />
              </div>
              <div className="form-group">
                <label className="form-label">Model</label>
                <input className="form-input" placeholder="e.g. Camry" {...f('model')} />
              </div>
              <div className="form-group">
                <label className="form-label">Year</label>
                <input className="form-input" type="number" min="1900" max={new Date().getFullYear() + 1} {...f('year')} />
              </div>
              <div className="form-group">
                <label className="form-label">Plate Number</label>
                <input className="form-input" placeholder="e.g. BA 1 CHA 1234" {...f('vehicleNumber')} />
              </div>
              <div className="form-group">
                <label className="form-label">Vehicle Type</label>
                <select className="form-select" {...f('vehicleType')}>
                  <option>Car</option><option>SUV</option><option>Truck</option><option>Van</option><option>Motorcycle</option><option>Other</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Color</label>
                <input className="form-input" placeholder="e.g. Silver" {...f('color')} />
              </div>
              <div className="form-group">
                <label className="form-label">Engine Type</label>
                <input className="form-input" placeholder="e.g. V6, 2.0L" {...f('engineType')} />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Registering...' : 'Register Customer'}
            </button>
            <button type="button" className="btn btn-outline" onClick={reset}>Clear</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CustomerRegistration;
