import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { appointmentsApi } from '../../api';
import Sidebar from '../../components/Sidebar';

const SERVICE_TYPES = ['Oil Change', 'Tire Replacement', 'Brake Service', 'Engine Tune-Up', 'AC Service', 'Battery Replacement', 'Suspension Service', 'Other'];

const statusBadge = (s) => {
  const map = { Pending: 'badge-warning', Confirmed: 'badge-primary', Completed: 'badge-success', Cancelled: 'badge-danger' };
  return <span className={`badge ${map[s] || 'badge-muted'}`}>{s}</span>;
};

const Appointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ serviceType: 'Oil Change', appointmentDate: '', notes: '' });

  const load = async () => {
    setLoading(true);
    try { const { data } = await appointmentsApi.getAll(); setAppointments(data); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await appointmentsApi.create({ ...form, appointmentDate: new Date(form.appointmentDate).toISOString() });
      toast.success('Appointment booked!');
      setModal(false);
      setForm({ serviceType: 'Oil Change', appointmentDate: '', notes: '' });
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Booking failed'); }
  };

  const cancel = async (id) => {
    if (!window.confirm('Cancel this appointment?')) return;
    try {
      await appointmentsApi.update(id, { status: 'Cancelled' });
      toast.success('Appointment cancelled');
      load();
    } catch { toast.error('Failed to cancel'); }
  };

  return (
    <div className="layout">
      <Sidebar />
      <div className="main-content">
        <div className="header"><h1>My Appointments</h1></div>
        <div className="page-header">
          <div className="page-title">Appointments ({appointments.length})</div>
          <button className="btn btn-primary" onClick={() => setModal(true)}>+ Book Appointment</button>
        </div>

        <div className="card">
          {loading ? <div className="spinner" /> : appointments.length === 0 ? (
            <div className="empty-state"><h3>No appointments booked</h3><p>Book your first service appointment</p></div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead><tr><th>Service</th><th>Date & Time</th><th>Status</th><th>Notes</th><th>Booked On</th><th>Actions</th></tr></thead>
                <tbody>
                  {appointments.map(a => (
                    <tr key={a.id}>
                      <td><strong>{a.serviceType}</strong></td>
                      <td>{new Date(a.appointmentDate).toLocaleString()}</td>
                      <td>{statusBadge(a.status)}</td>
                      <td className="text-muted">{a.notes || '-'}</td>
                      <td>{new Date(a.createdAt).toLocaleDateString()}</td>
                      <td>
                        {(a.status === 'Pending' || a.status === 'Confirmed') && (
                          <button className="btn btn-danger btn-sm" onClick={() => cancel(a.id)}>Cancel</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {modal && (
          <div className="modal-overlay" onClick={() => setModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <span className="modal-title">Book Service Appointment</span>
                <button className="btn btn-outline btn-sm" onClick={() => setModal(false)}>✕</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="form-group">
                    <label className="form-label">Service Type *</label>
                    <select className="form-select" required value={form.serviceType} onChange={e => setForm({ ...form, serviceType: e.target.value })}>
                      {SERVICE_TYPES.map(s => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Preferred Date & Time *</label>
                    <input className="form-input" type="datetime-local" required
                      min={new Date().toISOString().slice(0, 16)}
                      value={form.appointmentDate} onChange={e => setForm({ ...form, appointmentDate: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Notes</label>
                    <textarea className="form-input" rows={3} placeholder="Describe the issue or any special requests..."
                      value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline" onClick={() => setModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Book Appointment</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Appointments;
