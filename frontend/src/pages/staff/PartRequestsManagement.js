import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { partRequestsApi } from '../../api';
import Sidebar from '../../components/Sidebar';

const STATUS_OPTIONS = ['Pending', 'InProgress', 'Available', 'Rejected'];

const STATUS_BADGE = {
  Pending:    'badge-warning',
  InProgress: 'badge-info',
  Available:  'badge-success',
  Rejected:   'badge-danger',
};

const PartRequestsManagement = () => {
  const [requests, setRequests] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // holds the selected request
  const [response, setResponse] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await partRequestsApi.getAll();
      setRequests(data);
    } catch {
      toast.error('Failed to load part requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    setFiltered(statusFilter ? requests.filter(r => r.status === statusFilter) : requests);
  }, [statusFilter, requests]);

  const openModal = (req) => {
    setModal(req);
    setNewStatus(req.status);
    setResponse(req.adminResponse || '');
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!newStatus) return;
    setSaving(true);
    try {
      await partRequestsApi.updateStatus(modal.id, { status: newStatus, adminResponse: response || null });
      toast.success('Part request updated');
      setModal(null);
      load();
    } catch {
      toast.error('Failed to update request');
    } finally {
      setSaving(false);
    }
  };

  const counts = {
    total:      requests.length,
    pending:    requests.filter(r => r.status === 'Pending').length,
    inProgress: requests.filter(r => r.status === 'InProgress').length,
    available:  requests.filter(r => r.status === 'Available').length,
    rejected:   requests.filter(r => r.status === 'Rejected').length,
  };

  return (
    <div className="layout">
      <Sidebar />
      <div className="main-content">
        <div className="header"><h1>Part Requests</h1></div>

        <div className="page-header">
          <div>
            <div className="page-title">Customer Part Requests</div>
            <p className="text-muted" style={{ fontSize: 13, marginTop: 2 }}>
              Review and respond to parts customers have requested
            </p>
          </div>
        </div>

        {/* Stats */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total</div>
            <div className="stat-value">{counts.total}</div>
          </div>
          <div className="stat-card warning">
            <div className="stat-label">Pending</div>
            <div className="stat-value">{counts.pending}</div>
          </div>
          <div className="stat-card accent">
            <div className="stat-label">In Progress</div>
            <div className="stat-value">{counts.inProgress}</div>
          </div>
          <div className="stat-card success">
            <div className="stat-label">Available</div>
            <div className="stat-value">{counts.available}</div>
          </div>
          <div className="stat-card danger">
            <div className="stat-label">Rejected</div>
            <div className="stat-value">{counts.rejected}</div>
          </div>
        </div>

        <div className="card">
          {/* Filter tabs */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
            {[['', 'All'], ...STATUS_OPTIONS.map(s => [s, s])].map(([val, label]) => (
              <button
                key={val}
                className={`btn btn-sm ${statusFilter === val ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setStatusFilter(val)}
              >
                {label}
                {val === '' && counts.total > 0 && (
                  <span style={{ marginLeft: 5, background: 'rgba(255,255,255,0.15)', borderRadius: 10, padding: '0 6px', fontSize: 11 }}>
                    {counts.total}
                  </span>
                )}
                {val === 'Pending' && counts.pending > 0 && (
                  <span style={{ marginLeft: 5, background: 'rgba(245,158,11,0.3)', borderRadius: 10, padding: '0 6px', fontSize: 11 }}>
                    {counts.pending}
                  </span>
                )}
              </button>
            ))}
          </div>

          {loading ? <div className="spinner" /> : filtered.length === 0 ? (
            <div className="empty-state">
              <h3>{statusFilter ? `No ${statusFilter} requests` : 'No part requests yet'}</h3>
              <p>Customers will appear here when they request unavailable parts</p>
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Customer</th>
                    <th>Part Name</th>
                    <th>Vehicle Info</th>
                    <th>Description</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(r => (
                    <tr key={r.id}>
                      <td style={{ color: 'var(--text-muted)' }}>#{r.id}</td>
                      <td><strong>{r.customerName}</strong></td>
                      <td><strong>{r.partName}</strong></td>
                      <td className="text-muted">{r.vehicleInfo || '—'}</td>
                      <td style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                          className="text-muted">
                        {r.description || '—'}
                      </td>
                      <td>
                        <span className={`badge ${STATUS_BADGE[r.status] || 'badge-muted'}`}>
                          {r.status}
                        </span>
                      </td>
                      <td className="text-muted">{new Date(r.createdAt).toLocaleDateString()}</td>
                      <td>
                        <button className="btn btn-outline btn-sm" onClick={() => openModal(r)}>
                          Respond
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Respond modal */}
        {modal && (
          <div className="modal-overlay" onClick={() => setModal(null)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <span className="modal-title">Respond to Part Request #{modal.id}</span>
                <button className="btn btn-outline btn-sm" onClick={() => setModal(null)}>✕</button>
              </div>
              <form onSubmit={handleUpdate}>
                <div className="modal-body">
                  {/* Request details */}
                  <div style={{ background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)', padding: '14px 16px', marginBottom: 18 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div>
                        <div style={{ fontSize: 11, color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: 3 }}>Customer</div>
                        <div style={{ fontWeight: 600 }}>{modal.customerName}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 11, color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: 3 }}>Part Requested</div>
                        <div style={{ fontWeight: 600 }}>{modal.partName}</div>
                      </div>
                      {modal.vehicleInfo && (
                        <div>
                          <div style={{ fontSize: 11, color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: 3 }}>Vehicle Info</div>
                          <div>{modal.vehicleInfo}</div>
                        </div>
                      )}
                      <div>
                        <div style={{ fontSize: 11, color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: 3 }}>Submitted</div>
                        <div>{new Date(modal.createdAt).toLocaleDateString()}</div>
                      </div>
                    </div>
                    {modal.description && (
                      <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                        <div style={{ fontSize: 11, color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: 4 }}>Description</div>
                        <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{modal.description}</div>
                      </div>
                    )}
                  </div>

                  <div className="form-group">
                    <label className="form-label">Update Status *</label>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {STATUS_OPTIONS.map(s => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setNewStatus(s)}
                          className={`btn btn-sm ${newStatus === s ? 'btn-primary' : 'btn-outline'}`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Response to Customer</label>
                    <textarea
                      className="form-input"
                      rows={3}
                      placeholder={
                        newStatus === 'Available'  ? 'e.g. The part is now available in stock. Visit us or call to purchase.' :
                        newStatus === 'InProgress' ? 'e.g. We are sourcing this part and will update you within 3–5 days.' :
                        newStatus === 'Rejected'   ? 'e.g. Unfortunately we are unable to source this part at this time.' :
                        'Optional message to the customer...'
                      }
                      value={response}
                      onChange={e => setResponse(e.target.value)}
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline" onClick={() => setModal(null)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Saving...' : 'Save Response'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PartRequestsManagement;
