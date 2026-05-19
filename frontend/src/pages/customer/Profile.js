import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { customersApi, vehiclesApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';


const emptyVehicle = { make: '', model: '', year: new Date().getFullYear(), vehicleNumber: '', vehicleType: 'Car', color: '', engineType: '' };

const Profile = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [profileForm, setProfileForm] = useState({ name: '', phone: '', address: '' });
  const [pendingOrders, setPendingOrders] = useState([]);
  const [vehicleModal, setVehicleModal] = useState(false);
  const [vehicleForm, setVehicleForm] = useState(emptyVehicle);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = async () => {
    if (!user?.customerProfileId) return;
    const [profileRes, historyRes] = await Promise.all([
      customersApi.getById(user.customerProfileId),
      customersApi.getHistory(user.customerProfileId),
    ]);
    setProfile(profileRes.data);
    setProfileForm({ name: profileRes.data.name, phone: profileRes.data.phone || '', address: profileRes.data.address || '' });
    const unpaid = (historyRes.data.orders || []).filter(o => o.isCredit && !o.isPaid);
    setPendingOrders(unpaid);
    setLoading(false);
  };

  useEffect(() => { loadProfile(); }, [user]);

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    try {
      await customersApi.update(user.customerProfileId, profileForm);
      toast.success('Profile updated!');
      loadProfile();
    } catch { toast.error('Update failed'); }
  };

  const openAddVehicle = () => { setVehicleForm(emptyVehicle); setEditingVehicle(null); setVehicleModal(true); };
  const openEditVehicle = (v) => {
    setVehicleForm({ make: v.make, model: v.model, year: v.year, vehicleNumber: v.vehicleNumber, vehicleType: v.vehicleType || 'Car', color: v.color || '', engineType: v.engineType || '' });
    setEditingVehicle(v);
    setVehicleModal(true);
  };

  const handleVehicleSubmit = async (e) => {
    e.preventDefault();
    const payload = { ...vehicleForm, year: parseInt(vehicleForm.year) };
    try {
      if (editingVehicle) {
        await vehiclesApi.update(user.customerProfileId, editingVehicle.id, payload);
        toast.success('Vehicle updated');
      } else {
        await vehiclesApi.add(user.customerProfileId, payload);
        toast.success('Vehicle added');
      }
      setVehicleModal(false);
      loadProfile();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const deleteVehicle = async (vehicleId) => {
    if (!window.confirm('Remove this vehicle?')) return;
    try {
      await vehiclesApi.delete(user.customerProfileId, vehicleId);
      toast.success('Vehicle removed');
      loadProfile();
    } catch { toast.error('Failed to remove vehicle'); }
  };

  const vf = (k) => ({ value: vehicleForm[k], onChange: e => setVehicleForm({ ...vehicleForm, [k]: e.target.value }) });

  if (loading) return <div className="layout"><Sidebar /><div className="main-content"><div className="spinner" /></div></div>;

  return (
    <div className="layout">
      <Sidebar />
      <div className="main-content">
        <div className="header"><h1>Profile & Vehicles</h1></div>

        <div className="card">
          <div className="card-title">Personal Information</div>
          <form onSubmit={handleProfileUpdate}>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input className="form-input" required value={profileForm.name} onChange={e => setProfileForm({ ...profileForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email (cannot change)</label>
                <input className="form-input" value={profile?.email || ''} disabled style={{ background: 'var(--surface-2)', color: 'var(--text-muted)', cursor: 'not-allowed' }} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={profileForm.phone} onChange={e => setProfileForm({ ...profileForm, phone: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Address</label>
              <input className="form-input" value={profileForm.address} onChange={e => setProfileForm({ ...profileForm, address: e.target.value })} />
            </div>
            {pendingOrders.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--danger)', marginBottom: 8 }}>
                  Pending Credit Payments ({pendingOrders.length})
                </div>
                {pendingOrders.map(o => {
                  const overdue = o.paymentDueDate && new Date(o.paymentDueDate) < new Date();
                  return (
                    <div key={o.id} className="alert alert-error" style={{ marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <div>
                        <strong>Order #{o.id}</strong>
                        <span style={{ marginLeft: 10 }}>NPR {o.totalAmount.toFixed(2)}</span>
                      </div>
                      <div style={{ fontSize: 12 }}>
                        {o.paymentDueDate
                          ? <>Due: <strong>{new Date(o.paymentDueDate).toLocaleDateString()}</strong>
                              {overdue && <span style={{ marginLeft: 6, color: 'var(--danger)', fontWeight: 700 }}>— OVERDUE</span>}
                            </>
                          : 'No due date set'}
                      </div>
                    </div>
                  );
                })}
                <div style={{ textAlign: 'right', fontSize: 13, fontWeight: 700, color: 'var(--danger)' }}>
                  Total due: NPR {pendingOrders.reduce((s, o) => s + o.totalAmount, 0).toFixed(2)}
                </div>
              </div>
            )}
            <button type="submit" className="btn btn-primary">Save Changes</button>
          </form>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div className="card-title" style={{ marginBottom: 0 }}>My Vehicles ({profile?.vehicles.length || 0})</div>
            <button className="btn btn-primary" onClick={openAddVehicle}>+ Add Vehicle</button>
          </div>
          {profile?.vehicles.length === 0 ? (
            <div className="empty-state"><h3>No vehicles registered</h3><p>Add your vehicle to get service</p></div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead><tr><th>Make</th><th>Model</th><th>Year</th><th>Plate</th><th>Type</th><th>Color</th><th>Actions</th></tr></thead>
                <tbody>
                  {profile.vehicles.map(v => (
                    <tr key={v.id}>
                      <td>{v.make}</td><td>{v.model}</td><td>{v.year}</td>
                      <td><strong>{v.vehicleNumber}</strong></td>
                      <td>{v.vehicleType || '-'}</td><td>{v.color || '-'}</td>
                      <td>
                        <div className="table-actions">
                          <button className="btn btn-outline btn-sm" onClick={() => openEditVehicle(v)}>Edit</button>
                          <button className="btn btn-danger btn-sm" onClick={() => deleteVehicle(v.id)}>Remove</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {vehicleModal && (
          <div className="modal-overlay" onClick={() => setVehicleModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <span className="modal-title">{editingVehicle ? 'Edit Vehicle' : 'Add Vehicle'}</span>
                <button className="btn btn-outline btn-sm" onClick={() => setVehicleModal(false)}>✕</button>
              </div>
              <form onSubmit={handleVehicleSubmit}>
                <div className="modal-body">
                  <div className="form-grid">
                    <div className="form-group"><label className="form-label">Make *</label><input className="form-input" required {...vf('make')} /></div>
                    <div className="form-group"><label className="form-label">Model *</label><input className="form-input" required {...vf('model')} /></div>
                    <div className="form-group"><label className="form-label">Year *</label><input className="form-input" type="number" min="1900" max={new Date().getFullYear() + 1} required {...vf('year')} /></div>
                    <div className="form-group"><label className="form-label">Plate Number *</label><input className="form-input" required {...vf('vehicleNumber')} /></div>
                    <div className="form-group"><label className="form-label">Type</label>
                      <select className="form-select" {...vf('vehicleType')}><option>Car</option><option>SUV</option><option>Truck</option><option>Van</option><option>Motorcycle</option><option>Other</option></select>
                    </div>
                    <div className="form-group"><label className="form-label">Color</label><input className="form-input" {...vf('color')} /></div>
                    <div className="form-group"><label className="form-label">Engine Type</label><input className="form-input" {...vf('engineType')} /></div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline" onClick={() => setVehicleModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">{editingVehicle ? 'Update' : 'Add'}</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;
