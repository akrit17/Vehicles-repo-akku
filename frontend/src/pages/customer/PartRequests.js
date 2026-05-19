import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { partRequestsApi } from '../../api';
import Sidebar from '../../components/Sidebar';

const statusBadge = (s) => {
  const map = { Pending: 'badge-warning', InProgress: 'badge-info', Available: 'badge-success', Rejected: 'badge-danger' };
  return <span className={`badge ${map[s] || 'badge-muted'}`}>{s}</span>;
};

const PartRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ partName: '', description: '', vehicleInfo: '' });

  const load = async () => {
    setLoading(true);
    try { const { data } = await partRequestsApi.getAll(); setRequests(data); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await partRequestsApi.create(form);
      toast.success('Part request submitted!');
      setModal(false);
      setForm({ partName: '', description: '', vehicleInfo: '' });
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Submission failed'); }
  };

  return (
    <div className="layout">
      <Sidebar />
      <div className="main-content">
        <div className="header"><h1>Request Unavailable Parts</h1></div>
        <div className="page-header">
          <div>
            <div className="page-title">My Part Requests ({requests.length})</div>
            <p className="text-muted" style={{ fontSize: 13, marginTop: 2 }}>Can't find a part? Submit a request and we'll source it for you.</p>
          </div>
          <button className="btn btn-primary" onClick={() => setModal(true)}>+ Request a Part</button>
        </div>

        <div className="card">
          {loading ? <div className="spinner" /> : requests.length === 0 ? (
            <div className="empty-state"><h3>No requests submitted</h3><p>Request any part not available in our inventory</p></div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead><tr><th>Part Name</th><th>Vehicle Info</th><th>Description</th><th>Status</th><th>Response</th><th>Date</th></tr></thead>
                <tbody>
                  {requests.map(r => (
                    <tr key={r.id}>
                      <td><strong>{r.partName}</strong></td>
                      <td className="text-muted">{r.vehicleInfo || '-'}</td>
                      <td className="text-muted" style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.description || '-'}</td>
                      <td>{statusBadge(r.status)}</td>
                      <td>{r.adminResponse || '-'}</td>
                      <td>{new Date(r.createdAt).toLocaleDateString()}</td>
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
                <span className="modal-title">Request Unavailable Part</span>
                <button className="btn btn-outline btn-sm" onClick={() => setModal(false)}>✕</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="form-group">
                    <label className="form-label">Part Name *</label>
                    <input className="form-input" required placeholder="e.g. Toyota Camry Front Bumper"
                      value={form.partName} onChange={e => setForm({ ...form, partName: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Vehicle Info</label>
                    <input className="form-input" placeholder="e.g. 2019 Toyota Camry 2.5L"
                      value={form.vehicleInfo} onChange={e => setForm({ ...form, vehicleInfo: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description / Additional Details</label>
                    <textarea className="form-input" rows={3}
                      placeholder="Any additional information about the part you need..."
                      value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline" onClick={() => setModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Submit Request</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PartRequests;
