import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { partsApi, customersApi, reportsApi } from '../../api';
import Sidebar from '../../components/Sidebar';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend,
  PieChart, Pie, Cell, LineChart, Line,
} from 'recharts';

const COLORS = ['#7c6ff7', '#f59e0b', '#22c55e', '#2dd4bf', '#f43f5e', '#a89cf8'];
const PIE_COLORS = { 'In Stock': '#22c55e', 'Low Stock': '#f59e0b', 'Out of Stock': '#f43f5e' };

const CustomTooltip = ({ active, payload, label, prefix = 'NPR ' }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: '#1e2230', border: '1px solid #2a2f42', borderRadius: 8, padding: '10px 14px', fontSize: 12 }}>
      <p style={{ fontWeight: 600, marginBottom: 4, color: '#e8eaf0' }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>{p.name}: {prefix}{Number(p.value).toLocaleString()}</p>
      ))}
    </div>
  );
};

const AdminDashboard = () => {
  const [stats, setStats] = useState({ parts: 0, lowStock: 0, customers: 0, revenue: 0, pendingCredits: 0, profit: 0 });
  const [chartData, setChartData] = useState([]);
  const [stockData, setStockData] = useState([]);
  const [topCustomers, setTopCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [partsRes, customersRes, reportRes, creditsRes, inventoryRes, topRes, lowStockRes] = await Promise.all([
          partsApi.getAll({ pageSize: 1 }),
          customersApi.getAll({ pageSize: 1 }),
          reportsApi.financial({ type: 'monthly' }),
          customersApi.getPendingCredits(),
          reportsApi.inventory(),
          customersApi.getTopSpenders(6),
          partsApi.getAll({ lowStock: true, pageSize: 1 }),
        ]);

        const rep = reportRes.data;
        setStats({
          parts: partsRes.data.total,
          lowStock: lowStockRes.data.total,
          customers: customersRes.data.total,
          revenue: rep.totalRevenue,
          pendingCredits: creditsRes.data.length,
          profit: rep.grossProfit,
        });

        setChartData(rep.dailySummaries.map(d => ({
          date: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          Revenue: Number(d.revenue.toFixed(2)),
          Cost: Number(d.purchaseCost.toFixed(2)),
          Profit: Number((d.revenue - d.purchaseCost).toFixed(2)),
        })));

        // Stock status pie
        const inv = inventoryRes.data;
        const inStock = inv.totalParts - inv.lowStockParts - inv.outOfStockParts;
        setStockData([
          { name: 'In Stock', value: inStock },
          { name: 'Low Stock', value: inv.lowStockParts },
          { name: 'Out of Stock', value: inv.outOfStockParts },
        ].filter(d => d.value > 0));

        setTopCustomers(topRes.data.slice(0, 6).map(c => ({
          name: c.name.split(' ')[0],
          Spent: Number(c.totalSpent.toFixed(2)),
          Orders: c.orderCount,
        })));
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="layout">
      <Sidebar />
      <div className="main-content">
        <div className="header"><h1>Admin Dashboard</h1></div>

        {loading ? <div className="spinner" /> : (
          <>
            {/* Stats */}
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-label">Total Parts</div>
                <div className="stat-value">{stats.parts}</div>
              </div>
              <div className="stat-card danger">
                <div className="stat-label">Low Stock</div>
                <div className="stat-value">{stats.lowStock}</div>
              </div>
              <div className="stat-card success">
                <div className="stat-label">Customers</div>
                <div className="stat-value">{stats.customers}</div>
              </div>
              <div className="stat-card accent">
                <div className="stat-label">Monthly Revenue</div>
                <div className="stat-value">NPR {stats.revenue.toLocaleString('en-US', { maximumFractionDigits: 0 })}</div>
              </div>
              <div className="stat-card success">
                <div className="stat-label">Gross Profit</div>
                <div className="stat-value">NPR {stats.profit.toLocaleString('en-US', { maximumFractionDigits: 0 })}</div>
              </div>
              <div className="stat-card warning">
                <div className="stat-label">Pending Credits</div>
                <div className="stat-value">{stats.pendingCredits}</div>
              </div>
            </div>

            {/* Row 1 charts */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 16, marginBottom: 18 }}>
              {/* Revenue / Cost / Profit bar */}
              <div className="card" style={{ marginBottom: 0 }}>
                <div className="card-title">Monthly Revenue, Cost & Profit</div>
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={chartData} barGap={2}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="date" fontSize={10} tick={{ fill: '#8b90a7' }} />
                      <YAxis fontSize={10} tick={{ fill: '#8b90a7' }} tickFormatter={v => `NPR ${v >= 1000 ? (v/1000).toFixed(0)+'k' : v}`} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend wrapperStyle={{ fontSize: 12, color: '#8b90a7' }} />
                      <Bar dataKey="Revenue" fill="#7c6ff7" radius={[3,3,0,0]} />
                      <Bar dataKey="Cost"    fill="#f43f5e" radius={[3,3,0,0]} />
                      <Bar dataKey="Profit"  fill="#22c55e" radius={[3,3,0,0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="empty-state"><h3>No sales data this month</h3></div>
                )}
              </div>

              {/* Stock status pie */}
              <div className="card" style={{ marginBottom: 0 }}>
                <div className="card-title">Inventory Status</div>
                {stockData.length > 0 ? (
                  <>
                    <ResponsiveContainer width="100%" height={180}>
                      <PieChart>
                        <Pie data={stockData} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`} labelLine={false} fontSize={11}>
                          {stockData.map((entry) => (
                            <Cell key={entry.name} fill={PIE_COLORS[entry.name] || '#94a3b8'} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v, name) => [v + ' parts', name]} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {stockData.map(d => (
                        <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                          <span style={{ width: 10, height: 10, borderRadius: 2, background: PIE_COLORS[d.name], flexShrink: 0 }} />
                          <span style={{ color: '#8b90a7', flex: 1 }}>{d.name}</span>
                          <strong>{d.value}</strong>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="empty-state"><h3>No inventory data</h3></div>
                )}
              </div>
            </div>

            {/* Top customers chart */}
            {topCustomers.length > 0 && (
              <div className="card">
                <div className="card-title">Top Customers by Total Spend</div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={topCustomers} layout="vertical" margin={{ left: 10, right: 30 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
                    <XAxis type="number" fontSize={10} tick={{ fill: '#8b90a7' }} tickFormatter={v => `NPR ${v >= 1000 ? (v/1000).toFixed(1)+'k' : v}`} />
                    <YAxis type="category" dataKey="name" fontSize={11} tick={{ fill: '#e8eaf0' }} width={60} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="Spent" fill="#7c6ff7" radius={[0,3,3,0]} label={{ position: 'right', fontSize: 10, fill: '#8b90a7', formatter: v => `NPR ${v.toLocaleString()}` }} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Quick Actions */}
            <div className="card">
              <div className="card-title">Quick Actions</div>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <Link to="/admin/parts" className="btn btn-primary">Manage Parts</Link>
                <Link to="/admin/vendors" className="btn btn-accent">Manage Vendors</Link>
                <Link to="/admin/purchases" className="btn btn-success">New Purchase Invoice</Link>
                <Link to="/admin/staff" className="btn btn-outline">Manage Staff</Link>
                <Link to="/admin/reports" className="btn btn-outline">Full Reports</Link>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
