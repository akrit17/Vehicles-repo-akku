import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { staffApi } from '../../api';
import Sidebar from '../../components/Sidebar';

const emptyForm = { name: '', email: '', password: '', phone: '', role: 'Staff' };

const StaffManagement = () => {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const load = async () => {
    setLoading(true);
    try { const { data } = await staffApi.getAll(); setStaff(data); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => { setForm(emptyForm); setEditing(null); setModal(true); };
  const openEdit = (s) => { setForm({ name: s.name, email: s.email, password: '', phone: s.phone || '', role: s.role }); setEditing(s); setModal(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await staffApi.update(editing.id, form);
        toast.success('Staff updated');
      } else {
        await staffApi.register(form);
        toast.success('Staff registered');
      }
      setModal(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Deactivate staff member "${name}"?`)) return;
    try {
      await staffApi.delete(id);
      toast.success('Staff deactivated');
      load();
    } catch { toast.error('Failed to deactivate'); }
  };

  const f = (k) => ({ value: form[k], onChange: e => setForm({ ...form, [k]: e.target.value }) });

  return (
    <div className="layout">
      <Sidebar />
      <div className="main-content">
        <div className="header"><h1>Staff Management</h1></div>
        <div className="page-header">
          <div className="page-title">Staff Members ({staff.length})</div>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Staff</button>
        </div>
        <div className="card">
          {loading ? <div className="spinner" /> : (
            <div className="table-wrapper">
              <table>
                <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Joined</th><th>Actions</th></tr></thead>
                <tbody>
                  {staff.map(s => (
                    <tr key={s.id}>
                      <td><strong>{s.name}</strong></td>
                      <td>{s.email}</td>
                      <td>{s.phone || '-'}</td>
                      <td><span className={`badge ${s.role === 'Admin' ? 'badge-danger' : 'badge-primary'}`}>{s.role}</span></td>
                      <td>{new Date(s.createdAt).toLocaleDateString()}</td>
                      <td>
                        <div className="table-actions">
                          <button className="btn btn-outline btn-sm" onClick={() => openEdit(s)}>Edit</button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(s.id, s.name)}>Deactivate</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {staff.length === 0 && <tr><td colSpan={6}><div className="empty-state"><h3>No staff members</h3></div></td></tr>}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {modal && (
          <div className="modal-overlay" onClick={() => setModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <span className="modal-title">{editing ? 'Edit Staff' : 'Register Staff'}</span>
                <button className="btn btn-outline btn-sm" onClick={() => setModal(false)}>✕</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">Full Name *</label>
                      <input className="form-input" required {...f('name')} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Email *</label>
                      <input className="form-input" type="email" required disabled={!!editing} {...f('email')} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Password {editing ? '(leave blank to keep)' : '*'}</label>
                      <input className="form-input" type="password" required={!editing} minLength={6} {...f('password')} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone</label>
                      <input className="form-input" {...f('phone')} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Role *</label>
                      <select className="form-select" {...f('role')}>
                        <option value="Staff">Staff</option>
                        <option value="Admin">Admin</option>
                      </select>
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline" onClick={() => setModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">{editing ? 'Update' : 'Register'}</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StaffManagement;
