import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { purchasesApi, vendorsApi, partsApi } from '../../api';
import Sidebar from '../../components/Sidebar';

const PurchaseInvoices = () => {
  const [invoices, setInvoices] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [vendors, setVendors] = useState([]);
  const [allParts, setAllParts] = useState([]);
  const [form, setForm] = useState({ vendorId: '', notes: '', invoiceDate: '' });
  const [items, setItems] = useState([{ vehiclePartId: '', quantity: 1, unitPrice: '' }]);
  const [viewInvoice, setViewInvoice] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await purchasesApi.getAll({ page, pageSize: 10 });
      setInvoices(data.data);
      setTotal(data.total);
    } finally { setLoading(false); }
  }, [page]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    vendorsApi.getAll().then(r => setVendors(r.data));
    partsApi.getAll({ pageSize: 200 }).then(r => setAllParts(r.data.data));
  }, []);

  const addItem = () => setItems([...items, { vehiclePartId: '', quantity: 1, unitPrice: '' }]);
  const removeItem = (i) => setItems(items.filter((_, idx) => idx !== i));
  const updateItem = (i, key, val) => {
    const updated = [...items];
    updated[i] = { ...updated[i], [key]: val };
    // Auto-fill price from part
    if (key === 'vehiclePartId' && val) {
      const part = allParts.find(p => p.id === parseInt(val));
      if (part) updated[i].unitPrice = part.price;
    }
    setItems(updated);
  };

  const calcTotal = () => items.reduce((sum, i) => sum + (parseFloat(i.unitPrice) || 0) * (parseInt(i.quantity) || 0), 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.vendorId) return toast.error('Please select a vendor.');
    if (items.some(i => !i.vehiclePartId)) return toast.error('Please select a part for every line item.');
    if (items.some(i => !i.unitPrice || parseFloat(i.unitPrice) <= 0)) return toast.error('Unit price must be greater than 0.');

    const payload = {
      vendorId: parseInt(form.vendorId),
      notes: form.notes,
      invoiceDate: form.invoiceDate || undefined,
      items: items.map(i => ({ vehiclePartId: parseInt(i.vehiclePartId), quantity: parseInt(i.quantity), unitPrice: parseFloat(i.unitPrice) }))
    };
    try {
      await purchasesApi.create(payload);
      toast.success('Purchase invoice created & stock updated');
      setModal(false);
      setForm({ vendorId: '', notes: '', invoiceDate: '' });
      setItems([{ vehiclePartId: '', quantity: 1, unitPrice: '' }]);
      load();
    } catch (err) {
      const msg = err.response?.data?.message
        || (err.response?.data?.errors ? Object.values(err.response.data.errors).flat().join(', ') : null)
        || 'Failed to create invoice';
      toast.error(msg);
    }
  };

  return (
    <div className="layout">
      <Sidebar />
      <div className="main-content">
        <div className="header"><h1>Purchase Invoices</h1></div>
        <div className="page-header">
          <div className="page-title">Purchase Invoices ({total})</div>
          <button className="btn btn-primary" onClick={() => setModal(true)}>+ New Purchase Invoice</button>
        </div>

        <div className="card">
          {loading ? <div className="spinner" /> : (
            <div className="table-wrapper">
              <table>
                <thead><tr><th>Invoice #</th><th>Vendor</th><th>Date</th><th>Total</th><th>Created By</th><th>Actions</th></tr></thead>
                <tbody>
                  {invoices.map(inv => (
                    <tr key={inv.id}>
                      <td>#{inv.id}</td>
                      <td>{inv.vendorName}</td>
                      <td>{new Date(inv.invoiceDate).toLocaleDateString()}</td>
                      <td><strong>NPR {inv.totalAmount.toFixed(2)}</strong></td>
                      <td>{inv.createdByName}</td>
                      <td><button className="btn btn-outline btn-sm" onClick={() => setViewInvoice(inv)}>View</button></td>
                    </tr>
                  ))}
                  {invoices.length === 0 && <tr><td colSpan={6}><div className="empty-state"><h3>No invoices yet</h3></div></td></tr>}
                </tbody>
              </table>
            </div>
          )}
          <div className="pagination">
            <button disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <button className="active">{page}</button>
            <button disabled={page * 10 >= total} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>

        {/* Create modal */}
        {modal && (
          <div className="modal-overlay" onClick={() => setModal(false)}>
            <div className="modal" style={{ maxWidth: 680 }} onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <span className="modal-title">New Purchase Invoice</span>
                <button className="btn btn-outline btn-sm" onClick={() => setModal(false)}>✕</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">Vendor *</label>
                      <select className="form-select" required value={form.vendorId} onChange={e => setForm({ ...form, vendorId: e.target.value })}>
                        <option value="">Select vendor</option>
                        {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Invoice Date</label>
                      <input className="form-input" type="date" value={form.invoiceDate} onChange={e => setForm({ ...form, invoiceDate: e.target.value })} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Notes</label>
                    <input className="form-input" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
                  </div>
                  <div className="card-title mt-16" style={{ marginTop: 16 }}>Items</div>
                  {items.map((item, i) => (
                    <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: 8, marginBottom: 8 }}>
                      <select className="form-select" required value={item.vehiclePartId} onChange={e => updateItem(i, 'vehiclePartId', e.target.value)}>
                        <option value="">Select part</option>
                        {allParts.map(p => <option key={p.id} value={p.id}>{p.name} ({p.partNumber || 'N/A'})</option>)}
                      </select>
                      <input className="form-input" type="number" min="1" required placeholder="Qty" value={item.quantity} onChange={e => updateItem(i, 'quantity', e.target.value)} />
                      <input className="form-input" type="number" step="0.01" min="0" required placeholder="Unit price" value={item.unitPrice} onChange={e => updateItem(i, 'unitPrice', e.target.value)} />
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => removeItem(i)} disabled={items.length === 1}>✕</button>
                    </div>
                  ))}
                  <button type="button" className="btn btn-outline btn-sm" onClick={addItem}>+ Add Item</button>
                  <div style={{ marginTop: 12, textAlign: 'right', fontWeight: 700, fontSize: 16 }}>
                    Total: NPR {calcTotal().toFixed(2)}
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline" onClick={() => setModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Create Invoice</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* View invoice modal */}
        {viewInvoice && (
          <div className="modal-overlay" onClick={() => setViewInvoice(null)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <span className="modal-title">Purchase Invoice #{viewInvoice.id}</span>
                <button className="btn btn-outline btn-sm" onClick={() => setViewInvoice(null)}>✕</button>
              </div>
              <div className="modal-body">
                <p><strong>Vendor:</strong> {viewInvoice.vendorName}</p>
                <p><strong>Date:</strong> {new Date(viewInvoice.invoiceDate).toLocaleDateString()}</p>
                <p><strong>Created by:</strong> {viewInvoice.createdByName}</p>
                {viewInvoice.notes && <p><strong>Notes:</strong> {viewInvoice.notes}</p>}
                <div className="table-wrapper" style={{ marginTop: 12 }}>
                  <table>
                    <thead><tr><th>Part</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead>
                    <tbody>
                      {viewInvoice.items.map(item => (
                        <tr key={item.id}>
                          <td>{item.partName}</td>
                          <td>{item.quantity}</td>
                          <td>NPR {item.unitPrice.toFixed(2)}</td>
                          <td>NPR {item.totalPrice.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div style={{ textAlign: 'right', marginTop: 12, fontWeight: 700, fontSize: 16 }}>
                  Total: NPR {viewInvoice.totalAmount.toFixed(2)}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PurchaseInvoices;
