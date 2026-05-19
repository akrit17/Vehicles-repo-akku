import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { vendorsApi } from '../../api';
import Sidebar from '../../components/Sidebar';

const emptyForm = { name: '', email: '', phone: '', address: '', contactPerson: '' };

const VendorManagement = () => {
  const [vendors, setVendors] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await vendorsApi.getAll({ search });
      setVendors(data);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setForm(emptyForm); setEditing(null); setModal(true); };
  const openEdit = (v) => { setForm({ name: v.name, email: v.email || '', phone: v.phone || '', address: v.address || '', contactPerson: v.contactPerson || '' }); setEditing(v); setModal(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await vendorsApi.update(editing.id, form);
        toast.success('Vendor updated');
      } else {
        await vendorsApi.create(form);
        toast.success('Vendor created');
      }
      setModal(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete vendor "${name}"?`)) return;
    try {
      await vendorsApi.delete(id);
      toast.success('Vendor deleted');
      load();
    } catch { toast.error('Failed to delete'); }
  };

  const f = (k) => ({ value: form[k], onChange: e => setForm({ ...form, [k]: e.target.value }) });

  return (
    <div className="layout">
      <Sidebar />
      <div className="main-content">
        <div className="header"><h1>Vendor Management</h1></div>
        <div className="page-header">
          <div className="page-title">Vendors ({vendors.length})</div>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Vendor</button>
        </div>
        <div className="search-bar">
          <input className="form-input" placeholder="Search by name or email..." value={search}
            onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="card">
          {loading ? <div className="spinner" /> : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr><th>Name</th><th>Contact Person</th><th>Email</th><th>Phone</th><th>Parts</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {vendors.map(v => (
                    <tr key={v.id}>
                      <td><strong>{v.name}</strong></td>
                      <td>{v.contactPerson || '-'}</td>
                      <td>{v.email || '-'}</td>
                      <td>{v.phone || '-'}</td>
                      <td><span className="badge badge-primary">{v.partsCount}</span></td>
                      <td>
                        <div className="table-actions">
                          <button className="btn btn-outline btn-sm" onClick={() => openEdit(v)}>Edit</button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(v.id, v.name)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {vendors.length === 0 && <tr><td colSpan={6}><div className="empty-state"><h3>No vendors found</h3></div></td></tr>}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {modal && (
          <div className="modal-overlay" onClick={() => setModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <span className="modal-title">{editing ? 'Edit Vendor' : 'Add Vendor'}</span>
                <button className="btn btn-outline btn-sm" onClick={() => setModal(false)}>✕</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">Vendor Name *</label>
                      <input className="form-input" required {...f('name')} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Contact Person</label>
                      <input className="form-input" {...f('contactPerson')} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Email</label>
                      <input className="form-input" type="email" {...f('email')} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone</label>
                      <input className="form-input" {...f('phone')} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Address</label>
                    <input className="form-input" {...f('address')} />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline" onClick={() => setModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">{editing ? 'Update' : 'Create'}</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VendorManagement;
