import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { partsApi, vendorsApi } from '../../api';
import Sidebar from '../../components/Sidebar';

const emptyForm = { name: '', description: '', category: '', partNumber: '', price: '', stockQuantity: '', vendorId: '' };

const PartsManagement = () => {
  const [parts, setParts] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [lowStockFilter, setLowStockFilter] = useState(false);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'create' | 'edit'
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await partsApi.getAll({ search, lowStock: lowStockFilter || undefined, page, pageSize: 15 });
      setParts(data.data);
      setTotal(data.total);
    } finally {
      setLoading(false);
    }
  }, [search, lowStockFilter, page]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { vendorsApi.getAll().then(r => setVendors(r.data)); }, []);

  const openCreate = () => { setForm(emptyForm); setEditing(null); setModal('form'); };
  const openEdit = (p) => {
    setForm({ name: p.name, description: p.description || '', category: p.category || '', partNumber: p.partNumber || '', price: p.price, stockQuantity: p.stockQuantity, vendorId: p.vendorId || '' });
    setEditing(p);
    setModal('form');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { ...form, price: parseFloat(form.price), stockQuantity: parseInt(form.stockQuantity), vendorId: form.vendorId ? parseInt(form.vendorId) : null };
    try {
      if (editing) {
        await partsApi.update(editing.id, payload);
        toast.success('Part updated successfully');
      } else {
        await partsApi.create(payload);
        toast.success('Part created successfully');
      }
      setModal(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete "${name}"?`)) return;
    try {
      await partsApi.delete(id);
      toast.success('Part deleted');
      load();
    } catch {
      toast.error('Failed to delete part');
    }
  };

  const stockBadge = (qty) => {
    if (qty === 0) return <span className="badge badge-danger">Out of Stock</span>;
    if (qty < 10) return <span className="badge badge-warning">Low: {qty}</span>;
    return <span className="badge badge-success">{qty}</span>;
  };

  const f = (k) => ({ value: form[k], onChange: e => setForm({ ...form, [k]: e.target.value }) });

  return (
    <div className="layout">
      <Sidebar />
      <div className="main-content">
        <div className="header"><h1>Parts Management</h1></div>
        <div className="page-header">
          <div className="page-title">Vehicle Parts ({total})</div>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Part</button>
        </div>

        <div className="search-bar">
          <input className="form-input" placeholder="Search by name or part number..." value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }} />
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap', fontSize: 13 }}>
            <input type="checkbox" checked={lowStockFilter} onChange={e => { setLowStockFilter(e.target.checked); setPage(1); }} />
            Low Stock Only
          </label>
        </div>

        <div className="card">
          {loading ? <div className="spinner" /> : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr><th>Name</th><th>Part #</th><th>Category</th><th>Price</th><th>Stock</th><th>Vendor</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {parts.map(p => (
                    <tr key={p.id}>
                      <td><strong>{p.name}</strong>{p.description && <div className="text-muted" style={{ fontSize: 11 }}>{p.description.slice(0, 50)}</div>}</td>
                      <td>{p.partNumber || '-'}</td>
                      <td>{p.category || '-'}</td>
                      <td>NPR {p.price.toFixed(2)}</td>
                      <td>{stockBadge(p.stockQuantity)}</td>
                      <td>{p.vendorName || '-'}</td>
                      <td>
                        <div className="table-actions">
                          <button className="btn btn-outline btn-sm" onClick={() => openEdit(p)}>Edit</button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(p.id, p.name)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {parts.length === 0 && <tr><td colSpan={7}><div className="empty-state"><h3>No parts found</h3></div></td></tr>}
                </tbody>
              </table>
            </div>
          )}
          <div className="pagination">
            <button disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <button className="active">{page}</button>
            <button disabled={page * 15 >= total} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>

        {modal === 'form' && (
          <div className="modal-overlay" onClick={() => setModal(null)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <span className="modal-title">{editing ? 'Edit Part' : 'Add New Part'}</span>
                <button className="btn btn-outline btn-sm" onClick={() => setModal(null)}>✕</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">Part Name *</label>
                      <input className="form-input" required {...f('name')} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Part Number</label>
                      <input className="form-input" {...f('partNumber')} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Category</label>
                      <input className="form-input" placeholder="e.g. Engine, Brakes" {...f('category')} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Vendor</label>
                      <select className="form-select" {...f('vendorId')}>
                        <option value="">No vendor</option>
                        {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Price (NPR) *</label>
                      <input className="form-input" type="number" step="0.01" min="0" required {...f('price')} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Stock Quantity *</label>
                      <input className="form-input" type="number" min="0" required {...f('stockQuantity')} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea className="form-input" rows={2} {...f('description')} />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline" onClick={() => setModal(null)}>Cancel</button>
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

export default PartsManagement;
