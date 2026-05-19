import { useState, useEffect, useRef } from 'react';
import { appointmentsApi } from '../../api';
import Sidebar from '../../components/Sidebar';
import toast from 'react-hot-toast';

const STATUS_OPTIONS = ['Pending', 'Confirmed', 'Completed', 'Cancelled'];

const STATUS_BADGE = {
  Pending:   'badge-warning',
  Confirmed: 'badge-info',
  Completed: 'badge-success',
  Cancelled: 'badge-muted',
};

const ACTIONS = {
  Pending:   [{ label: 'Confirm',  status: 'Confirmed', color: '#a89cf8' },
              { label: 'Complete', status: 'Completed', color: '#22c55e' },
              { label: 'Cancel',   status: 'Cancelled', color: '#f43f5e' }],
  Confirmed: [{ label: 'Complete', status: 'Completed', color: '#22c55e' },
              { label: 'Cancel',   status: 'Cancelled', color: '#f43f5e' }],
};

const ActionsDropdown = ({ appointment, onUpdate, disabled }) => {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const btnRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (
        btnRef.current && !btnRef.current.contains(e.target) &&
        menuRef.current && !menuRef.current.contains(e.target)
      ) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const handleOpen = () => {
    const rect = btnRef.current.getBoundingClientRect();
    setCoords({ top: rect.bottom + 4, left: rect.right - 130 });
    setOpen(o => !o);
  };

  const actions = ACTIONS[appointment.status];
  if (!actions) return <span className="text-muted" style={{ fontSize: 12 }}>—</span>;

  return (
    <>
      <button
        ref={btnRef}
        className="btn btn-outline btn-sm"
        disabled={disabled}
        onClick={handleOpen}
        style={{ display: 'flex', alignItems: 'center', gap: 4 }}
      >
        Options
        <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div
          ref={menuRef}
          style={{
            position: 'fixed',
            top: coords.top,
            left: coords.left,
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            boxShadow: 'var(--shadow-md)',
            zIndex: 9999,
            minWidth: 130,
            overflow: 'hidden',
          }}
        >
          {actions.map(({ label, status, color }, i) => (
            <button
              key={status}
              onClick={() => { setOpen(false); onUpdate(appointment.id, status); }}
              style={{
                display: 'block', width: '100%', padding: '9px 14px',
                textAlign: 'left', background: 'none',
                border: 'none',
                borderBottom: i < actions.length - 1 ? '1px solid var(--border)' : 'none',
                fontSize: 13, color, fontWeight: 500, cursor: 'pointer',
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--bg)'}
              onMouseLeave={e => e.currentTarget.style.background = 'none'}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </>
  );
};

const AppointmentsManagement = () => {
  const [appointments, setAppointments] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await appointmentsApi.getAll({});
      setAppointments(data);
    } catch { toast.error('Failed to load appointments'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    setFiltered(
      statusFilter ? appointments.filter(a => a.status === statusFilter) : appointments
    );
  }, [statusFilter, appointments]);

  const updateStatus = async (id, status) => {
    setUpdatingId(id);
    try {
      await appointmentsApi.update(id, { status });
      setAppointments(prev => prev.map(a => a.id === id ? { ...a, status } : a));
      toast.success(`Appointment marked as ${status}`);
    } catch { toast.error('Failed to update status'); }
    finally { setUpdatingId(null); }
  };

  const upcoming  = appointments.filter(a => a.status === 'Pending' || a.status === 'Confirmed');
  const today     = new Date().toDateString();
  const todayCount = appointments.filter(a => new Date(a.appointmentDate).toDateString() === today).length;

  return (
    <div className="layout">
      <Sidebar />
      <div className="main-content">
        <div className="header"><h1>Appointments</h1></div>

        <div className="stats-grid" style={{ marginBottom: 20 }}>
          <div className="stat-card">
            <div className="stat-label">Total</div>
            <div className="stat-value">{appointments.length}</div>
          </div>
          <div className="stat-card warning">
            <div className="stat-label">Upcoming</div>
            <div className="stat-value">{upcoming.length}</div>
          </div>
          <div className="stat-card accent">
            <div className="stat-label">Today</div>
            <div className="stat-value">{todayCount}</div>
          </div>
          <div className="stat-card success">
            <div className="stat-label">Completed</div>
            <div className="stat-value">{appointments.filter(a => a.status === 'Completed').length}</div>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <div className="card-title" style={{ marginBottom: 0 }}>All Appointments</div>
            <div style={{ display: 'flex', gap: 8 }}>
              {['', ...STATUS_OPTIONS].map(s => (
                <button
                  key={s}
                  className={`btn btn-sm ${statusFilter === s ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setStatusFilter(s)}
                >
                  {s || 'All'}
                </button>
              ))}
            </div>
          </div>

          {loading ? <div className="spinner" /> : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Customer</th>
                    <th>Email</th>
                    <th>Service Type</th>
                    <th>Date & Time</th>
                    <th>Status</th>
                    <th>Notes</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(a => (
                    <tr key={a.id}>
                      <td>{a.id}</td>
                      <td><strong>{a.customerName}</strong></td>
                      <td>{a.customerEmail}</td>
                      <td>{a.serviceType}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        {new Date(a.appointmentDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        <div className="text-muted" style={{ fontSize: 11 }}>
                          {new Date(a.appointmentDate).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${STATUS_BADGE[a.status] || 'badge-muted'}`}>{a.status}</span>
                      </td>
                      <td style={{ maxWidth: 160, fontSize: 12, color: 'var(--text-muted)' }}>{a.notes || '—'}</td>
                      <td>
                        <ActionsDropdown
                          appointment={a}
                          onUpdate={updateStatus}
                          disabled={updatingId === a.id}
                        />
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={8}>
                        <div className="empty-state">
                          <h3>No appointments {statusFilter ? `with status "${statusFilter}"` : 'yet'}</h3>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AppointmentsManagement;
