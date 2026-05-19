import { useState, useEffect } from 'react';
import { customersApi, vehiclesApi, salesApi } from '../../api';
import Sidebar from '../../components/Sidebar';

const CustomerSearch = () => {
  const [searchType, setSearchType] = useState('name');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [history, setHistory] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  const fetchCustomers = async (params = {}) => {
    setLoading(true);
    setSelected(null);
    try {
      const { data } = await customersApi.getAll({ pageSize: 50, ...params });
      setResults(data.data);
    } finally { setLoading(false); }
  };

  // Load all customers on mount
  useEffect(() => { fetchCustomers(); }, []);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return fetchCustomers();
    const params = searchType === 'vehicleNumber'
      ? { vehicleNumber: query }
      : { search: query };
    fetchCustomers(params);
  };

  const viewCustomer = async (customer) => {
    setSelected(customer);
    setHistoryLoading(true);
    try {
      const { data } = await customersApi.getHistory(customer.id);
      setHistory(data);
    } finally { setHistoryLoading(false); }
  };

  return (
    <div className="layout">
      <Sidebar />
      <div className="main-content">
        <div className="header"><h1>Customer Search</h1></div>

        <div className="card">
          <div className="card-title">Search Customers</div>
          <form onSubmit={handleSearch}>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              {[['name', 'Name / Email'], ['phone', 'Phone / ID'], ['vehicleNumber', 'Vehicle Number']].map(([v, l]) => (
                <label key={v} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 13 }}>
                  <input type="radio" checked={searchType === v} onChange={() => setSearchType(v)} />
                  {l}
                </label>
              ))}
            </div>
            <div className="search-bar">
              <input className="form-input" placeholder={`Search by ${searchType}...`} value={query}
                onChange={e => setQuery(e.target.value)} />
              <button type="submit" className="btn btn-primary" disabled={loading}>Search</button>
            </div>
          </form>

          {loading && <div className="spinner" />}
          {!loading && results.length > 0 && (
            <div className="table-wrapper">
              <table>
                <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Phone</th><th>Total Spent</th><th>Vehicles</th><th>Actions</th></tr></thead>
                <tbody>
                  {results.map(c => (
                    <tr key={c.id}>
                      <td>#{c.id}</td>
                      <td><strong>{c.name}</strong></td>
                      <td>{c.email}</td>
                      <td>{c.phone || '-'}</td>
                      <td>NPR {c.totalSpent.toFixed(2)}</td>
                      <td>{c.vehicles.length} vehicle(s)</td>
                      <td><button className="btn btn-primary btn-sm" onClick={() => viewCustomer(c)}>View Details</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {!loading && results.length === 0 && <div className="empty-state"><h3>No customers found</h3></div>}
        </div>

        {selected && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <div className="card-title" style={{ marginBottom: 0 }}>Customer Profile: {selected.name}</div>
              <button className="btn btn-outline btn-sm" onClick={() => setSelected(null)}>✕ Close</button>
            </div>

            <div className="form-grid">
              <div><strong>Name:</strong> {selected.name}</div>
              <div><strong>Email:</strong> {selected.email}</div>
              <div><strong>Phone:</strong> {selected.phone || '-'}</div>
              <div><strong>Address:</strong> {selected.address || '-'}</div>
              <div><strong>Total Spent:</strong> NPR {selected.totalSpent.toFixed(2)}</div>
              <div>
                <strong>Credit Status:</strong>{' '}
                {selected.hasPendingCredit
                  ? <span className="badge badge-danger">Pending: NPR {selected.pendingCreditAmount.toFixed(2)}</span>
                  : <span className="badge badge-success">Clear</span>}
              </div>
              <div><strong>Member Since:</strong> {new Date(selected.createdAt).toLocaleDateString()}</div>
            </div>

            {selected.vehicles.length > 0 && (
              <>
                <div className="card-title" style={{ marginTop: 16 }}>Vehicles</div>
                <div className="table-wrapper">
                  <table>
                    <thead><tr><th>Make</th><th>Model</th><th>Year</th><th>Plate</th><th>Type</th><th>Color</th></tr></thead>
                    <tbody>
                      {selected.vehicles.map(v => (
                        <tr key={v.id}>
                          <td>{v.make}</td><td>{v.model}</td><td>{v.year}</td>
                          <td><strong>{v.vehicleNumber}</strong></td>
                          <td>{v.vehicleType || '-'}</td><td>{v.color || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {historyLoading ? <div className="spinner" /> : history && (
              <>
                <div className="card-title" style={{ marginTop: 16 }}>Purchase History ({history.orders.length} orders)</div>
                <div className="table-wrapper">
                  <table>
                    <thead><tr><th>Order #</th><th>Items</th><th>Sub Total</th><th>Discount</th><th>Total</th><th>Payment</th><th>Date</th></tr></thead>
                    <tbody>
                      {history.orders.map(o => (
                        <tr key={o.id}>
                          <td>#{o.id}</td>
                          <td>{o.items.map(i => `${i.partName} x${i.quantity}`).join(', ')}</td>
                          <td>NPR {o.subTotal.toFixed(2)}</td>
                          <td>{o.discountAmount > 0 ? <span className="loyalty-badge">-NPR {o.discountAmount.toFixed(2)}</span> : '-'}</td>
                          <td><strong>NPR {o.totalAmount.toFixed(2)}</strong></td>
                          <td><span className={`badge ${o.isPaid ? 'badge-success' : 'badge-warning'}`}>{o.isPaid ? 'Paid' : 'Credit'}</span></td>
                          <td>{new Date(o.createdAt).toLocaleDateString()}</td>
                        </tr>
                      ))}
                      {history.orders.length === 0 && <tr><td colSpan={7} className="text-muted text-center" style={{ padding: 20 }}>No purchases yet</td></tr>}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default CustomerSearch;
