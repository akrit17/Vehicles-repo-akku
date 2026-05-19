import { useState, useEffect } from 'react';
import { customersApi, salesApi } from '../../api';
import Sidebar from '../../components/Sidebar';
import toast from 'react-hot-toast';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell, Legend,
} from 'recharts';

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: '#1e2230', border: '1px solid #2a2f42', borderRadius: 8, padding: '10px 14px', fontSize: 12 }}>
      <p style={{ fontWeight: 600, marginBottom: 4, color: '#e8eaf0' }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>
          {p.name}: {p.name === 'Orders' ? p.value : `NPR ${Number(p.value).toLocaleString()}`}
        </p>
      ))}
    </div>
  );
};

const CustomerReports = () => {
  const [tab, setTab] = useState('topSpenders');
  const [topSpenders, setTopSpenders] = useState([]);
  const [regulars, setRegulars] = useState([]);
  const [pendingCredits, setPendingCredits] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadTab = async (t = tab) => {
    setLoading(true);
    try {
      if (t === 'topSpenders') { const { data } = await customersApi.getTopSpenders(15); setTopSpenders(data); }
      else if (t === 'regulars') { const { data } = await customersApi.getRegulars(3); setRegulars(data); }
      else if (t === 'pendingCredits') { const { data } = await customersApi.getPendingCredits(); setPendingCredits(data); }
    } finally { setLoading(false); }
  };

  useEffect(() => { loadTab(); }, [tab]);

  const markPaid = async (customerId) => {
    try {
      const { data } = await customersApi.getHistory(customerId);
      const unpaid = data.orders.find(o => !o.isPaid);
      if (!unpaid) return;
      await salesApi.markPaid(unpaid.id);
      toast.success('Marked as paid');
      try {
        await salesApi.sendEmail(unpaid.id);
        toast.success('Invoice emailed to customer');
      } catch {
        toast.error('Payment marked but failed to send invoice email');
      }
      loadTab('pendingCredits');
    } catch { toast.error('Failed to mark paid'); }
  };

  // Chart data
  const spendersChart = topSpenders.slice(0, 8).map(c => ({
    name: c.name.split(' ')[0],
    Spent: Number(c.totalSpent.toFixed(2)),
    Orders: c.totalOrders,
  }));

  const regularsChart = regulars.slice(0, 10).map(c => ({
    name: c.name.split(' ')[0],
    Orders: c.totalOrders,
  }));

  const creditsPieData = (() => {
    const overdue = pendingCredits.filter(c => c.overdueDays > 0).length;
    const pending  = pendingCredits.length - overdue;
    return [
      { name: 'Overdue',   value: overdue },
      { name: 'Not Yet Due', value: pending },
    ].filter(d => d.value > 0);
  })();

  const totalCreditAmt = pendingCredits.reduce((s, c) => s + c.pendingCreditAmount, 0);

  const tabs = [
    { key: 'topSpenders',    label: 'Top Spenders' },
    { key: 'regulars',       label: 'Regular Customers' },
    { key: 'pendingCredits', label: 'Pending Credits' },
  ];

  return (
    <div className="layout">
      <Sidebar />
      <div className="main-content">
        <div className="header"><h1>Customer Reports</h1></div>

        {/* Print-only header */}
        <div style={{ display: 'none' }} className="print-only">
          <h2 style={{ marginBottom: 4 }}>VehicleParts — Customer Report</h2>
          <p style={{ fontSize: 12, color: '#555' }}>
            {tabs.find(t => t.key === tab)?.label} &nbsp;·&nbsp; Generated {new Date().toLocaleDateString()}
          </p>
        </div>

        <div className="no-print" style={{ display: 'flex', gap: 8, marginBottom: 20, justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            {tabs.map(t => (
              <button key={t.key} className={`btn ${tab === t.key ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab(t.key)}>
                {t.label}
                {t.key === 'pendingCredits' && pendingCredits.length > 0 &&
                  <span className="badge badge-danger" style={{ marginLeft: 6 }}>{pendingCredits.length}</span>}
              </button>
            ))}
          </div>
          <button
            className="btn btn-outline"
            onClick={() => window.print()}
            style={{ display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
            </svg>
            Export PDF
          </button>
        </div>

        {loading ? <div className="spinner" /> : (
          <>
            {/* ── TOP SPENDERS ── */}
            {tab === 'topSpenders' && (
              <>
                <div className="stats-grid">
                  <div className="stat-card accent">
                    <div className="stat-label">Customers Ranked</div>
                    <div className="stat-value">{topSpenders.length}</div>
                  </div>
                  <div className="stat-card success">
                    <div className="stat-label">Top Spender</div>
                    <div className="stat-value" style={{ fontSize: 16 }}>{topSpenders[0]?.name || '—'}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Highest Spend</div>
                    <div className="stat-value">NPR {topSpenders[0]?.totalSpent.toLocaleString('en-US', { maximumFractionDigits: 0 }) || '0'}</div>
                  </div>
                </div>

                {spendersChart.length > 0 && (
                  <div className="card">
                    <div className="card-title">Top Customers — Total Spend</div>
                    <ResponsiveContainer width="100%" height={260}>
                      <BarChart data={spendersChart} layout="vertical" margin={{ left: 0, right: 60 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
                        <XAxis type="number" fontSize={10} tick={{ fill: '#8b90a7' }}
                          tickFormatter={v => `NPR ${v >= 1000 ? (v/1000).toFixed(1)+'k' : v}`} />
                        <YAxis type="category" dataKey="name" fontSize={11} tick={{ fill: '#e8eaf0' }} width={70} />
                        <Tooltip content={<ChartTooltip />} />
                        <Bar dataKey="Spent" fill="#7c6ff7" radius={[0,3,3,0]}
                          label={{ position: 'right', fontSize: 10, fill: '#8b90a7', formatter: v => `NPR ${Number(v).toLocaleString()}` }} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}

                <div className="card">
                  <div className="card-title">Full Ranking</div>
                  <div className="table-wrapper">
                    <table>
                      <thead><tr><th>Rank</th><th>Name</th><th>Email</th><th>Phone</th><th>Total Spent</th><th>Orders</th></tr></thead>
                      <tbody>
                        {topSpenders.map((c, i) => (
                          <tr key={c.customerProfileId}>
                            <td><strong>#{i + 1}</strong></td>
                            <td><strong>{c.name}</strong></td>
                            <td>{c.email}</td>
                            <td>{c.phone || '—'}</td>
                            <td><strong style={{ color: 'var(--success)' }}>NPR {c.totalSpent.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong></td>
                            <td>{c.totalOrders}</td>
                          </tr>
                        ))}
                        {topSpenders.length === 0 && <tr><td colSpan={6}><div className="empty-state"><h3>No data</h3></div></td></tr>}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {/* ── REGULARS ── */}
            {tab === 'regulars' && (
              <>
                <div className="stats-grid">
                  <div className="stat-card accent">
                    <div className="stat-label">Regular Customers</div>
                    <div className="stat-value">{regulars.length}</div>
                  </div>
                  <div className="stat-card success">
                    <div className="stat-label">Most Orders</div>
                    <div className="stat-value">{regulars[0]?.totalOrders || 0}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Avg Orders</div>
                    <div className="stat-value">
                      {regulars.length ? (regulars.reduce((s, c) => s + c.totalOrders, 0) / regulars.length).toFixed(1) : 0}
                    </div>
                  </div>
                </div>

                {regularsChart.length > 0 && (
                  <div className="card">
                    <div className="card-title">Orders per Customer</div>
                    <ResponsiveContainer width="100%" height={240}>
                      <BarChart data={regularsChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                        <XAxis dataKey="name" fontSize={10} tick={{ fill: '#8b90a7' }} />
                        <YAxis fontSize={10} tick={{ fill: '#8b90a7' }} allowDecimals={false} />
                        <Tooltip content={<ChartTooltip />} />
                        <Bar dataKey="Orders" fill="#2dd4bf" radius={[3,3,0,0]}
                          label={{ position: 'top', fontSize: 10, fill: '#8b90a7' }} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}

                <div className="card">
                  <div className="card-title">Regular Customers (3+ orders)</div>
                  <div className="table-wrapper">
                    <table>
                      <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Total Orders</th><th>Last Purchase</th></tr></thead>
                      <tbody>
                        {regulars.map(c => (
                          <tr key={c.customerProfileId}>
                            <td><strong>{c.name}</strong></td>
                            <td>{c.email}</td>
                            <td>{c.phone || '—'}</td>
                            <td><span className="badge badge-primary">{c.totalOrders} orders</span></td>
                            <td>{c.lastOrderDate ? new Date(c.lastOrderDate).toLocaleDateString() : '—'}</td>
                          </tr>
                        ))}
                        {regulars.length === 0 && <tr><td colSpan={5}><div className="empty-state"><h3>No regular customers yet</h3></div></td></tr>}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {/* ── PENDING CREDITS ── */}
            {tab === 'pendingCredits' && (
              <>
                <div className="stats-grid">
                  <div className="stat-card danger">
                    <div className="stat-label">Customers with Credit</div>
                    <div className="stat-value">{pendingCredits.length}</div>
                  </div>
                  <div className="stat-card warning">
                    <div className="stat-label">Total Amount Due</div>
                    <div className="stat-value">NPR {totalCreditAmt.toLocaleString('en-US', { maximumFractionDigits: 0 })}</div>
                  </div>
                  <div className="stat-card danger">
                    <div className="stat-label">Overdue</div>
                    <div className="stat-value">{pendingCredits.filter(c => c.overdueDays > 0).length}</div>
                  </div>
                </div>

                {pendingCredits.length > 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 16, marginBottom: 18 }}>
                    {/* Amount due per customer bar */}
                    <div className="card" style={{ marginBottom: 0 }}>
                      <div className="card-title">Amount Due per Customer</div>
                      <ResponsiveContainer width="100%" height={220}>
                        <BarChart data={pendingCredits.slice(0, 8).map(c => ({
                          name: c.name.split(' ')[0],
                          Amount: Number(c.pendingCreditAmount.toFixed(2)),
                        }))} layout="vertical" margin={{ left: 0, right: 60 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
                          <XAxis type="number" fontSize={10} tick={{ fill: '#8b90a7' }}
                            tickFormatter={v => `NPR ${v >= 1000 ? (v/1000).toFixed(1)+'k' : v}`} />
                          <YAxis type="category" dataKey="name" fontSize={11} tick={{ fill: '#e8eaf0' }} width={70} />
                          <Tooltip content={<ChartTooltip />} />
                          <Bar dataKey="Amount" fill="#dc2626" radius={[0,3,3,0]}
                            label={{ position: 'right', fontSize: 10, fill: '#8b90a7', formatter: v => `NPR ${Number(v).toLocaleString()}` }} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Overdue vs not-yet-due pie */}
                    <div className="card" style={{ marginBottom: 0 }}>
                      <div className="card-title">Overdue Status</div>
                      <ResponsiveContainer width="100%" height={160}>
                        <PieChart>
                          <Pie data={creditsPieData} cx="50%" cy="50%" outerRadius={60} dataKey="value"
                            label={({ percent }) => `${(percent * 100).toFixed(0)}%`} labelLine={false} fontSize={11}>
                            <Cell fill="#dc2626" />
                            <Cell fill="#b45309" />
                          </Pie>
                          <Tooltip formatter={(v, name) => [v + ' customers', name]} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {creditsPieData.map((d, i) => (
                          <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                            <span style={{ width: 10, height: 10, borderRadius: 2, background: i === 0 ? '#dc2626' : '#b45309', flexShrink: 0 }} />
                            <span style={{ flex: 1, color: 'var(--text-muted)' }}>{d.name}</span>
                            <strong>{d.value}</strong>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <div className="card">
                  <div className="card-title">Pending Credit Payments</div>
                  <div className="table-wrapper">
                    <table>
                      <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Amount Due</th><th>Due Date</th><th>Overdue</th><th className="no-print">Actions</th></tr></thead>
                      <tbody>
                        {pendingCredits.map(c => (
                          <tr key={c.customerProfileId}>
                            <td><strong>{c.name}</strong></td>
                            <td>{c.email}</td>
                            <td>{c.phone || '—'}</td>
                            <td><strong style={{ color: 'var(--danger)' }}>NPR {c.pendingCreditAmount.toFixed(2)}</strong></td>
                            <td>{c.creditDueDate ? new Date(c.creditDueDate).toLocaleDateString() : '—'}</td>
                            <td>
                              {c.overdueDays > 0
                                ? <span className="badge badge-danger">{c.overdueDays} days overdue</span>
                                : <span className="badge badge-warning">Not yet due</span>}
                            </td>
                            <td className="no-print"><button className="btn btn-success btn-sm" onClick={() => markPaid(c.customerProfileId)}>Mark Paid</button></td>
                          </tr>
                        ))}
                        {pendingCredits.length === 0 && <tr><td colSpan={7}><div className="empty-state"><h3>No pending credits</h3></div></td></tr>}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default CustomerReports;
