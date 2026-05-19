import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { salesApi, customersApi } from '../../api';
import Sidebar from '../../components/Sidebar';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend,
  PieChart, Pie, Cell, BarChart, Bar,
} from 'recharts';

const PIE_COLORS = ['#7c6ff7', '#f59e0b'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: '#1e2230', border: '1px solid #2a2f42', borderRadius: 8, padding: '10px 14px', fontSize: 12 }}>
      <p style={{ fontWeight: 600, marginBottom: 4, color: '#e8eaf0' }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>
          {p.name}: {p.name === 'Revenue' ? `NPR ${Number(p.value).toLocaleString()}` : p.value}
        </p>
      ))}
    </div>
  );
};

const StaffDashboard = () => {
  const [stats, setStats] = useState({ todaySales: 0, todayRevenue: 0, customers: 0, pendingCredits: 0 });
  const [recentSales, setRecentSales] = useState([]);
  const [weeklyData, setWeeklyData] = useState([]);
  const [paymentData, setPaymentData] = useState([]);
  const [hourlyData, setHourlyData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [salesRes, customersRes, creditsRes] = await Promise.all([
          salesApi.getAll({ page: 1, pageSize: 100 }),
          customersApi.getAll({ pageSize: 1 }),
          customersApi.getPendingCredits(),
        ]);

        const allSales = salesRes.data.data;
        const today = new Date();
        const todayStr = today.toDateString();

        const todaySales = allSales.filter(s => new Date(s.createdAt).toDateString() === todayStr);

        setStats({
          todaySales: todaySales.length,
          todayRevenue: todaySales.reduce((s, o) => s + o.totalAmount, 0),
          customers: customersRes.data.total,
          pendingCredits: creditsRes.data.length,
        });

        setRecentSales(allSales.slice(0, 5));

        // Build last-7-days trend
        const days = Array.from({ length: 7 }, (_, i) => {
          const d = new Date(today);
          d.setDate(d.getDate() - (6 - i));
          return d;
        });
        setWeeklyData(days.map(d => {
          const label = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
          const daySales = allSales.filter(s => new Date(s.createdAt).toDateString() === d.toDateString());
          return {
            date: label,
            Sales: daySales.length,
            Revenue: Number(daySales.reduce((s, o) => s + o.totalAmount, 0).toFixed(2)),
          };
        }));

        // Paid vs Credit pie
        const paid = allSales.filter(s => s.isPaid).length;
        const credit = allSales.length - paid;
        if (allSales.length > 0) {
          setPaymentData([
            { name: 'Paid', value: paid },
            { name: 'Credit', value: credit },
          ]);
        }

        // Today's hourly sales bar
        const hourBuckets = Array.from({ length: 12 }, (_, i) => ({ hour: `${(i * 2).toString().padStart(2, '0')}:00`, Sales: 0, Revenue: 0 }));
        todaySales.forEach(s => {
          const h = new Date(s.createdAt).getHours();
          const bucket = Math.floor(h / 2);
          if (hourBuckets[bucket]) {
            hourBuckets[bucket].Sales += 1;
            hourBuckets[bucket].Revenue = Number((hourBuckets[bucket].Revenue + s.totalAmount).toFixed(2));
          }
        });
        setHourlyData(hourBuckets.filter((_, i) => i <= Math.floor(new Date().getHours() / 2) + 1));

      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  return (
    <div className="layout">
      <Sidebar />
      <div className="main-content">
        <div className="header"><h1>Staff Dashboard</h1></div>
        {loading ? <div className="spinner" /> : (
          <>
            {/* Stats */}
            <div className="stats-grid">
              <div className="stat-card accent">
                <div className="stat-label">Today's Sales</div>
                <div className="stat-value">{stats.todaySales}</div>
              </div>
              <div className="stat-card success">
                <div className="stat-label">Today's Revenue</div>
                <div className="stat-value">NPR {stats.todayRevenue.toFixed(2)}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Total Customers</div>
                <div className="stat-value">{stats.customers}</div>
              </div>
              <div className="stat-card warning">
                <div className="stat-label">Pending Credits</div>
                <div className="stat-value">{stats.pendingCredits}</div>
              </div>
            </div>

            {/* Row 1: Weekly trend + Paid vs Credit */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 16, marginBottom: 18 }}>
              {/* 7-day line chart */}
              <div className="card" style={{ marginBottom: 0 }}>
                <div className="card-title">Last 7 Days — Sales & Revenue</div>
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={weeklyData} margin={{ right: 12 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="date" fontSize={10} tick={{ fill: '#8b90a7' }} />
                    <YAxis yAxisId="left" fontSize={10} tick={{ fill: '#8b90a7' }} />
                    <YAxis yAxisId="right" orientation="right" fontSize={10} tick={{ fill: '#8b90a7' }} tickFormatter={v => `NPR ${v >= 1000 ? (v/1000).toFixed(1)+'k' : v}`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Line yAxisId="left"  type="monotone" dataKey="Sales"   stroke="#7c6ff7" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                    <Line yAxisId="right" type="monotone" dataKey="Revenue" stroke="#22c55e" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Paid vs Credit pie */}
              <div className="card" style={{ marginBottom: 0 }}>
                <div className="card-title">Payment Breakdown</div>
                {paymentData.length > 0 ? (
                  <>
                    <ResponsiveContainer width="100%" height={180}>
                      <PieChart>
                        <Pie data={paymentData} cx="50%" cy="50%" outerRadius={70} dataKey="value"
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                          labelLine={false} fontSize={11}>
                          {paymentData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
                        </Pie>
                        <Tooltip formatter={(v, name) => [v + ' orders', name]} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {paymentData.map((d, i) => (
                        <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                          <span style={{ width: 10, height: 10, borderRadius: 2, background: PIE_COLORS[i], flexShrink: 0 }} />
                          <span style={{ color: '#8b90a7', flex: 1 }}>{d.name}</span>
                          <strong>{d.value} orders</strong>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="empty-state"><h3>No sales data</h3></div>
                )}
              </div>
            </div>

            {/* Today's hourly activity */}
            {hourlyData.some(h => h.Sales > 0) && (
              <div className="card">
                <div className="card-title">Today's Hourly Activity</div>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={hourlyData} barGap={2}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="hour" fontSize={10} tick={{ fill: '#8b90a7' }} />
                    <YAxis fontSize={10} tick={{ fill: '#8b90a7' }} allowDecimals={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="Sales" fill="#7c6ff7" radius={[3,3,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Quick Actions */}
            <div className="card">
              <div className="card-title">Quick Actions</div>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <Link to="/staff/sales" className="btn btn-primary">New Sale (POS)</Link>
                <Link to="/staff/customers/register" className="btn btn-accent">Register Customer</Link>
                <Link to="/staff/customers/search" className="btn btn-outline">Search Customer</Link>
                <Link to="/staff/reports" className="btn btn-outline">Customer Reports</Link>
              </div>
            </div>

            {/* Recent sales table */}
            <div className="card">
              <div className="card-title">Recent Sales</div>
              <div className="table-wrapper">
                <table>
                  <thead><tr><th>Order #</th><th>Customer</th><th>Total</th><th>Discount</th><th>Payment</th><th>Date</th></tr></thead>
                  <tbody>
                    {recentSales.map(s => (
                      <tr key={s.id}>
                        <td>#{s.id}</td>
                        <td>{s.customerName}</td>
                        <td><strong>NPR {s.totalAmount.toFixed(2)}</strong></td>
                        <td>{s.discountAmount > 0 ? <span className="loyalty-badge">-NPR {s.discountAmount.toFixed(2)}</span> : '-'}</td>
                        <td><span className={`badge ${s.isPaid ? 'badge-success' : 'badge-warning'}`}>{s.isPaid ? 'Paid' : 'Credit'}</span></td>
                        <td>{new Date(s.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                    {recentSales.length === 0 && (
                      <tr><td colSpan={6}><div className="empty-state"><h3>No sales yet</h3></div></td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default StaffDashboard;
