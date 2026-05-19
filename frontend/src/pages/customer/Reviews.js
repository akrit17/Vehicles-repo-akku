import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { reviewsApi } from '../../api';
import Sidebar from '../../components/Sidebar';

const StarRating = ({ value, onChange }) => (
  <div style={{ display: 'flex', gap: 4 }}>
    {[1,2,3,4,5].map(star => (
      <button key={star} type="button" style={{ fontSize: 28, background: 'none', border: 'none', cursor: 'pointer', color: star <= value ? '#ffa000' : '#e0e0e0', padding: 0 }}
        onClick={() => onChange(star)}>
        ★
      </button>
    ))}
  </div>
);

const Reviews = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ rating: 5, comment: '', serviceType: '' });

  const load = async () => {
    setLoading(true);
    try { const { data } = await reviewsApi.getAll(); setReviews(data); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await reviewsApi.create(form);
      toast.success('Thank you for your review!');
      setModal(false);
      setForm({ rating: 5, comment: '', serviceType: '' });
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to submit review'); }
  };

  const avgRating = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : 0;

  return (
    <div className="layout">
      <Sidebar />
      <div className="main-content">
        <div className="header"><h1>Service Reviews</h1></div>
        <div className="page-header">
          <div>
            <div className="page-title">Customer Reviews</div>
            {reviews.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                <span className="stars" style={{ fontSize: 18 }}>{'★'.repeat(Math.round(avgRating))}{'☆'.repeat(5 - Math.round(avgRating))}</span>
                <strong>{avgRating}</strong>
                <span className="text-muted">({reviews.length} reviews)</span>
              </div>
            )}
          </div>
          <button className="btn btn-primary" onClick={() => setModal(true)}>+ Write a Review</button>
        </div>

        {loading ? <div className="spinner" /> : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
            {reviews.map(r => (
              <div key={r.id} className="card" style={{ marginBottom: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <strong>{r.customerName}</strong>
                  <span className="stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
                </div>
                {r.serviceType && <span className="badge badge-primary" style={{ marginBottom: 8, display: 'inline-block' }}>{r.serviceType}</span>}
                <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6 }}>{r.comment || 'No comment provided.'}</p>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>{new Date(r.createdAt).toLocaleDateString()}</p>
              </div>
            ))}
            {reviews.length === 0 && (
              <div className="card" style={{ gridColumn: '1 / -1' }}>
                <div className="empty-state"><h3>No reviews yet</h3><p>Be the first to share your experience!</p></div>
              </div>
            )}
          </div>
        )}

        {modal && (
          <div className="modal-overlay" onClick={() => setModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <span className="modal-title">Write a Review</span>
                <button className="btn btn-outline btn-sm" onClick={() => setModal(false)}>✕</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="form-group">
                    <label className="form-label">Your Rating *</label>
                    <StarRating value={form.rating} onChange={r => setForm({ ...form, rating: r })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Service Type</label>
                    <input className="form-input" placeholder="e.g. Oil Change, Parts Purchase"
                      value={form.serviceType} onChange={e => setForm({ ...form, serviceType: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Your Review</label>
                    <textarea className="form-input" rows={4} placeholder="Share your experience with us..."
                      value={form.comment} onChange={e => setForm({ ...form, comment: e.target.value })} />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline" onClick={() => setModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Submit Review</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Reviews;
