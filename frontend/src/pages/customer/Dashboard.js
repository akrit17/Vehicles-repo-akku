import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { customersApi, partsApi, reviewsApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';

const CustomerDashboard = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [parts, setParts] = useState([]);
  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    if (user?.customerProfileId) {
      customersApi.getById(user.customerProfileId).then(r => setProfile(r.data)).catch(console.error);
    }
    partsApi.getAll({ pageSize: 6 }).then(r => setParts(r.data.data)).catch(console.error);
    reviewsApi.getAll().then(r => setReviews(r.data.slice(0, 3))).catch(console.error);
  }, [user]);

  return (
    <div className="layout">
      <Sidebar />
      <div className="main-content">
        <div className="header"><h1>My Dashboard</h1></div>

        <div className="welcome-banner">
          <h2 style={{ fontSize: 22, marginBottom: 4 }}>Welcome back, {user?.name}!</h2>
          <p>Vehicle Parts & Service Center — Your trusted automotive partner</p>
        </div>

        {profile && (
          <div className="stats-grid">
            <div className="stat-card success"><div className="stat-label">Total Spent</div><div className="stat-value">NPR {profile.totalSpent.toFixed(2)}</div></div>
            <div className="stat-card"><div className="stat-label">Vehicles Registered</div><div className="stat-value">{profile.vehicles.length}</div></div>
            {profile.hasPendingCredit && (
              <div className="stat-card danger"><div className="stat-label">Pending Credit</div><div className="stat-value">NPR {profile.pendingCreditAmount.toFixed(2)}</div></div>
            )}
          </div>
        )}

        <div className="card">
          <div className="card-title">Quick Actions</div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link to="/customer/appointments" className="btn btn-primary">Book Appointment</Link>
            <Link to="/customer/part-requests" className="btn btn-accent">Request a Part</Link>
            <Link to="/customer/history" className="btn btn-outline">View Purchase History</Link>
            <Link to="/customer/profile" className="btn btn-outline">Manage Profile</Link>
            <Link to="/customer/reviews" className="btn btn-outline">Write a Review</Link>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          <div className="card">
            <div className="card-title">Featured Parts</div>
            {parts.length === 0 ? <div className="text-muted">No parts available</div> : (
              <div style={{ display: 'grid', gap: 8 }}>
                {parts.map(p => (
                  <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
                    <div>
                      <strong>{p.name}</strong>
                      {p.category && <span className="badge badge-muted" style={{ marginLeft: 6 }}>{p.category}</span>}
                    </div>
                    <div style={{ fontWeight: 600, color: 'var(--primary)' }}>NPR {p.price.toFixed(2)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-title">Recent Reviews</div>
            {reviews.length === 0 ? <div className="text-muted">No reviews yet. <Link to="/customer/reviews" style={{ color: 'var(--primary)' }}>Be the first!</Link></div> : (
              reviews.map(r => (
                <div key={r.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                    <strong style={{ fontSize: 13 }}>{r.customerName}</strong>
                    <span className="stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
                  </div>
                  {r.comment && <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{r.comment}</p>}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerDashboard;
