import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { partsApi, customersApi, salesApi } from '../../api';
import Sidebar from '../../components/Sidebar';

const LOYALTY_THRESHOLD = 5000;
const LOYALTY_DISCOUNT = 10;

const SalesPoint = () => {
  const [customers, setCustomers] = useState([]);
  const [parts, setParts] = useState([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [cart, setCart] = useState([]);
  const [isCredit, setIsCredit] = useState(false);
  const [paymentDueDate, setPaymentDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [completedSale, setCompletedSale] = useState(null);

  useEffect(() => {
    partsApi.getAll({ pageSize: 200 }).then(r => setParts(r.data.data));
    customersApi.getAll({ pageSize: 50 }).then(r => setCustomers(r.data.data));
  }, []);

  const searchCustomers = async () => {
    const { data } = await customersApi.getAll(
      customerSearch.trim() ? { search: customerSearch } : { pageSize: 50 }
    );
    setCustomers(data.data);
  };

  const addToCart = (part) => {
    const existing = cart.find(i => i.vehiclePartId === part.id);
    if (existing) {
      if (existing.quantity >= part.stockQuantity) { toast.error(`Only ${part.stockQuantity} in stock`); return; }
      setCart(cart.map(i => i.vehiclePartId === part.id ? { ...i, quantity: i.quantity + 1 } : i));
    } else {
      if (part.stockQuantity === 0) { toast.error('Out of stock'); return; }
      setCart([...cart, { vehiclePartId: part.id, quantity: 1, name: part.name, unitPrice: part.price, partNumber: part.partNumber, stockQuantity: part.stockQuantity }]);
    }
  };

  const updateQty = (id, qty) => {
    const part = cart.find(i => i.vehiclePartId === id);
    if (qty < 1) { removeFromCart(id); return; }
    if (qty > part.stockQuantity) { toast.error(`Only ${part.stockQuantity} in stock`); return; }
    setCart(cart.map(i => i.vehiclePartId === id ? { ...i, quantity: qty } : i));
  };

  const removeFromCart = (id) => setCart(cart.filter(i => i.vehiclePartId !== id));

  const subTotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const discountPercent = subTotal > LOYALTY_THRESHOLD ? LOYALTY_DISCOUNT : 0;
  const discountAmount = (subTotal * discountPercent) / 100;
  const total = subTotal - discountAmount;

  const handleCheckout = async () => {
    if (!selectedCustomer) { toast.error('Please select a customer'); return; }
    if (cart.length === 0) { toast.error('Cart is empty'); return; }
    setLoading(true);
    try {
      const { data } = await salesApi.create({
        customerProfileId: selectedCustomer.id,
        items: cart.map(i => ({ vehiclePartId: i.vehiclePartId, quantity: i.quantity })),
        isCredit,
        paymentDueDate: isCredit && paymentDueDate ? new Date(paymentDueDate).toISOString() : null,
        notes: notes || null,
      });
      setCompletedSale(data);
      setCart([]);
      setSelectedCustomer(null);
      setCustomerSearch('');
      setCustomers([]);
      setIsCredit(false);
      setPaymentDueDate('');
      setNotes('');
      toast.success(`Sale #${data.id} completed!`);
    } catch (err) {
      const msg = err.response?.data?.message
        || (err.response?.data?.errors ? Object.values(err.response.data.errors).flat().join(', ') : null)
        || 'Sale failed';
      toast.error(msg);
    } finally { setLoading(false); }
  };

  const sendEmail = async (saleId) => {
    try {
      await salesApi.sendEmail(saleId);
      toast.success('Invoice emailed to customer!');
    } catch { toast.error('Failed to send email'); }
  };

  return (
    <div className="layout">
      <Sidebar />
      <div className="main-content">
        <div className="header"><h1>Point of Sale</h1></div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 20 }}>
          {/* Left: Parts & Customer */}
          <div>
            <div className="card">
              <div className="card-title">Select Customer</div>
              <div className="search-bar">
                <input className="form-input" placeholder="Search customer by name/email..." value={customerSearch}
                  onChange={e => setCustomerSearch(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && searchCustomers()} />
                <button className="btn btn-outline" onClick={searchCustomers}>Search</button>
              </div>
              {customers.length > 0 && !selectedCustomer && (
                <div style={{ border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden' }}>
                  {customers.map(c => (
                    <div key={c.id} style={{ padding: '10px 14px', cursor: 'pointer', borderBottom: '1px solid var(--border)', fontSize: 13 }}
                      onClick={() => { setSelectedCustomer(c); setCustomers([]); }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                      <strong>{c.name}</strong> — {c.email} — {c.phone || 'No phone'}
                    </div>
                  ))}
                </div>
              )}
              {selectedCustomer && (
                <div style={{ background: 'var(--primary-light)', border: '1px solid rgba(124,58,237,0.3)', padding: '10px 14px', borderRadius: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong>{selectedCustomer.name}</strong>
                    <span className="text-muted" style={{ marginLeft: 8 }}>{selectedCustomer.email}</span>
                    {selectedCustomer.hasPendingCredit && <span className="badge badge-warning" style={{ marginLeft: 8 }}>Has Pending Credit</span>}
                  </div>
                  <button className="btn btn-outline btn-sm" onClick={() => setSelectedCustomer(null)}>✕ Change</button>
                </div>
              )}
            </div>

            <div className="card">
              <div className="card-title">Available Parts</div>
              <div style={{ maxHeight: 360, overflowY: 'auto' }}>
                <table>
                  <thead><tr><th>Part</th><th>Category</th><th>Price</th><th>Stock</th><th></th></tr></thead>
                  <tbody>
                    {parts.filter(p => p.stockQuantity > 0).map(p => (
                      <tr key={p.id}>
                        <td><strong>{p.name}</strong><div className="text-muted" style={{ fontSize: 11 }}>{p.partNumber}</div></td>
                        <td>{p.category || '-'}</td>
                        <td>NPR {p.price.toFixed(2)}</td>
                        <td><span className={`badge ${p.stockQuantity < 10 ? 'badge-warning' : 'badge-success'}`}>{p.stockQuantity}</span></td>
                        <td><button className="btn btn-primary btn-sm" onClick={() => addToCart(p)}>+ Add</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right: Cart & Checkout */}
          <div>
            <div className="card">
              <div className="card-title">Cart ({cart.length} items)</div>
              {cart.length === 0 ? (
                <div className="empty-state" style={{ padding: 24 }}>
                  <h3>Cart is empty</h3><p>Select parts to add</p>
                </div>
              ) : (
                <>
                  {cart.map(i => (
                    <div key={i.vehiclePartId} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontSize: 13, fontWeight: 500 }}>{i.name}</span>
                        <button className="btn btn-danger btn-sm" onClick={() => removeFromCart(i.vehiclePartId)}>✕</button>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <button className="btn btn-outline btn-sm" onClick={() => updateQty(i.vehiclePartId, i.quantity - 1)}>-</button>
                          <span style={{ width: 28, textAlign: 'center', fontSize: 14 }}>{i.quantity}</span>
                          <button className="btn btn-outline btn-sm" onClick={() => updateQty(i.vehiclePartId, i.quantity + 1)}>+</button>
                        </div>
                        <span style={{ fontWeight: 600 }}>NPR {(i.unitPrice * i.quantity).toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                  <div style={{ marginTop: 12, paddingTop: 12, borderTop: '2px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span className="text-muted">Subtotal</span>
                      <span>NPR {subTotal.toFixed(2)}</span>
                    </div>
                    {discountPercent > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span><span className="loyalty-badge">Loyalty 10% OFF</span></span>
                        <span style={{ color: 'var(--success)', fontWeight: 600 }}>-NPR {discountAmount.toFixed(2)}</span>
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 16, marginTop: 8 }}>
                      <span>TOTAL</span>
                      <span>NPR {total.toFixed(2)}</span>
                    </div>
                    {subTotal > LOYALTY_THRESHOLD && <div style={{ fontSize: 11, color: 'var(--success)', marginTop: 4 }}>✓ Loyalty discount applied (spend ≥ NPR 5,000)</div>}
                    {subTotal > 0 && subTotal <= LOYALTY_THRESHOLD && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>Spend NPR {(LOYALTY_THRESHOLD - subTotal).toFixed(2)} more for 10% off</div>}
                  </div>

                  <div style={{ marginTop: 12 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, marginBottom: 8 }}>
                      <input type="checkbox" checked={isCredit} onChange={e => setIsCredit(e.target.checked)} />
                      Credit Payment
                    </label>
                    {isCredit && (
                      <div className="form-group">
                        <label className="form-label">Payment Due Date</label>
                        <input className="form-input" type="date" value={paymentDueDate} onChange={e => setPaymentDueDate(e.target.value)} />
                      </div>
                    )}
                    <div className="form-group">
                      <label className="form-label">Notes</label>
                      <input className="form-input" placeholder="Optional notes..." value={notes} onChange={e => setNotes(e.target.value)} />
                    </div>
                    {!selectedCustomer && (
                      <div className="alert alert-warning" style={{ marginBottom: 8, padding: '8px 12px' }}>
                        Select a customer above before completing the sale.
                      </div>
                    )}
                    <button className="btn btn-accent" style={{ width: '100%', justifyContent: 'center', padding: 12 }}
                      disabled={loading} onClick={handleCheckout}>
                      {loading ? 'Processing...' : `Complete Sale — NPR ${total.toFixed(2)}`}
                    </button>
                  </div>
                </>
              )}
            </div>

            {completedSale && (
              <div className="card success-box" style={{ marginTop: 0 }}>
                <div style={{ color: 'var(--success)', fontWeight: 700, marginBottom: 8 }}>Sale #{completedSale.id} Completed!</div>
                <p style={{ fontSize: 13, marginBottom: 8 }}>Customer: {completedSale.customerName} | Total: NPR {completedSale.totalAmount.toFixed(2)}</p>
                <button className="btn btn-success btn-sm" onClick={() => sendEmail(completedSale.id)}>Send Invoice by Email</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SalesPoint;
