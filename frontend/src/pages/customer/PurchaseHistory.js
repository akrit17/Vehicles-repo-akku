import { useState, useEffect } from 'react';
import { customersApi, salesApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import toast from 'react-hot-toast';

const PurchaseHistory = () => {
  const { user } = useAuth();
  const [history, setHistory] = useState({ orders: [], appointments: [] });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('orders');
  const [viewOrder, setViewOrder] = useState(null);

  useEffect(() => {
    if (!user?.customerProfileId) return;
    customersApi.getHistory(user.customerProfileId)
      .then(r => setHistory(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user]);

  const sendEmail = async (orderId) => {
    try {
      await salesApi.sendEmail(orderId);
      toast.success('Invoice sent to your email!');
    } catch { toast.error('Failed to send email'); }
  };

  return (
    <div className="layout">
      <Sidebar />
      <div className="main-content">
        <div className="header"><h1>Purchase & Service History</h1></div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          <button className={`btn ${tab === 'orders' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('orders')}>
            Purchases ({history.orders.length})
          </button>
          <button className={`btn ${tab === 'appointments' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('appointments')}>
            Service Appointments ({history.appointments.length})
          </button>
        </div>

        {loading ? <div className="spinner" /> : (
          <div className="card">
            {tab === 'orders' && (
              history.orders.length === 0 ? (
                <div className="empty-state"><h3>No purchases yet</h3></div>
              ) : (
                <div className="table-wrapper">
                  <table>
                    <thead><tr><th>Order #</th><th>Items</th><th>Subtotal</th><th>Discount</th><th>Total</th><th>Payment</th><th>Date</th><th>Actions</th></tr></thead>
                    <tbody>
                      {history.orders.map(o => (
                        <tr key={o.id}>
                          <td>#{o.id}</td>
                          <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {o.items.map(i => i.partName).join(', ')}
                          </td>
                          <td>NPR {o.subTotal.toFixed(2)}</td>
                          <td>{o.discountAmount > 0 ? <span className="loyalty-badge">-NPR {o.discountAmount.toFixed(2)}</span> : '-'}</td>
                          <td><strong>NPR {o.totalAmount.toFixed(2)}</strong></td>
                          <td><span className={`badge ${o.isPaid ? 'badge-success' : 'badge-warning'}`}>{o.isPaid ? 'Paid' : 'Credit'}</span></td>
                          <td>{new Date(o.createdAt).toLocaleDateString()}</td>
                          <td>
                            <div className="table-actions">
                              <button className="btn btn-outline btn-sm" onClick={() => setViewOrder(o)}>Details</button>
                              <button className="btn btn-primary btn-sm" onClick={() => sendEmail(o.id)}>Email</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {tab === 'appointments' && (
              history.appointments.length === 0 ? (
                <div className="empty-state"><h3>No service appointments</h3></div>
              ) : (
                <div className="table-wrapper">
                  <table>
                    <thead><tr><th>Service</th><th>Date</th><th>Status</th><th>Notes</th></tr></thead>
                    <tbody>
                      {history.appointments.map(a => (
                        <tr key={a.id}>
                          <td><strong>{a.serviceType}</strong></td>
                          <td>{new Date(a.appointmentDate).toLocaleString()}</td>
                          <td><span className={`badge ${a.status === 'Completed' ? 'badge-success' : a.status === 'Cancelled' ? 'badge-danger' : 'badge-warning'}`}>{a.status}</span></td>
                          <td className="text-muted">{a.notes || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}
          </div>
        )}

        {viewOrder && (
          <div className="modal-overlay" onClick={() => setViewOrder(null)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <span className="modal-title">Order #{viewOrder.id} Details</span>
                <button className="btn btn-outline btn-sm" onClick={() => setViewOrder(null)}>✕</button>
              </div>
              <div className="modal-body">
                <p><strong>Date:</strong> {new Date(viewOrder.createdAt).toLocaleString()}</p>
                <p><strong>Staff:</strong> {viewOrder.staffName || 'N/A'}</p>
                <p><strong>Status:</strong> {viewOrder.isPaid ? 'Paid' : 'Credit Pending'}</p>
                {viewOrder.notes && <p><strong>Notes:</strong> {viewOrder.notes}</p>}
                <div className="table-wrapper" style={{ marginTop: 12 }}>
                  <table>
                    <thead><tr><th>Part</th><th>Part #</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead>
                    <tbody>
                      {viewOrder.items.map(i => (
                        <tr key={i.id}>
                          <td>{i.partName}</td>
                          <td>{i.partNumber || '-'}</td>
                          <td>{i.quantity}</td>
                          <td>NPR {i.unitPrice.toFixed(2)}</td>
                          <td>NPR {i.totalPrice.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div style={{ textAlign: 'right', marginTop: 12 }}>
                  <p>Subtotal: NPR {viewOrder.subTotal.toFixed(2)}</p>
                  {viewOrder.discountAmount > 0 && <p style={{ color: 'var(--success)' }}>Loyalty Discount (10%): -NPR {viewOrder.discountAmount.toFixed(2)}</p>}
                  <p style={{ fontWeight: 700, fontSize: 16 }}>Total: NPR {viewOrder.totalAmount.toFixed(2)}</p>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-primary" onClick={() => { sendEmail(viewOrder.id); setViewOrder(null); }}>Send Invoice by Email</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PurchaseHistory;
