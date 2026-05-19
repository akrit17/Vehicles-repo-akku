import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { reportsApi } from '../../api';
import Sidebar from '../../components/Sidebar';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend,
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area,
} from 'recharts';

const PIE_STATUS_COLORS = { 'In Stock': '#22c55e', 'Low Stock': '#f59e0b', 'Out of Stock': '#f43f5e' };

const fmt = (v) => `NPR ${Number(v).toLocaleString()}`;

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: '#1e2230', border: '1px solid #2a2f42', borderRadius: 8, padding: '10px 14px', fontSize: 12 }}>
      <p style={{ fontWeight: 600, marginBottom: 4, color: '#e8eaf0' }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>
          {p.name}: {p.name === 'Sales' || p.name === 'Orders' ? p.value : fmt(p.value)}
        </p>
      ))}
    </div>
  );
};

const Reports = () => {
  const [tab, setTab] = useState('financial');
  const [reportType, setReportType] = useState('monthly');
  const [reportDate, setReportDate] = useState(new Date().toISOString().slice(0, 10));
  const [financial, setFinancial] = useState(null);
  const [inventory, setInventory] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadFinancial = async () => {
    setLoading(true);
    try {
      const { data } = await reportsApi.financial({ type: reportType, date: reportDate });
      setFinancial(data);
    } catch {
      toast.error('Failed to load financial report');
    } finally { setLoading(false); }
  };

  const loadInventory = async () => {
    setLoading(true);
    try {
      const { data } = await reportsApi.inventory();
      setInventory(data);
    } catch {
      toast.error('Failed to load inventory report');
    } finally { setLoading(false); }
  };

  useEffect(() => {
    if (tab === 'financial') loadFinancial();
    else loadInventory();
  }, [tab]);

  // Financial chart data
  const chartData = financial?.dailySummaries?.map(d => ({
    date: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    Revenue: Number(d.revenue.toFixed(2)),
    Cost:    Number(d.purchaseCost.toFixed(2)),
    Profit:  Number((d.revenue - d.purchaseCost).toFixed(2)),
    Sales:   d.salesCount,
  })) || [];

  const profitMargin = financial
    ? Number(((financial.grossProfit / (financial.totalRevenue || 1)) * 100).toFixed(1))
    : 0;

  // Inventory chart data
  const stockStatusData = inventory ? [
    { name: 'In Stock',     value: inventory.totalParts - inventory.lowStockParts - inventory.outOfStockParts },
    { name: 'Low Stock',    value: inventory.lowStockParts },
    { name: 'Out of Stock', value: inventory.outOfStockParts },
  ].filter(d => d.value > 0) : [];

  const topByValue = inventory
    ? [...inventory.parts].sort((a, b) => b.stockValue - a.stockValue).slice(0, 10).map(p => ({
        name: p.name.length > 16 ? p.name.slice(0, 14) + '…' : p.name,
        Value: Number(p.stockValue.toFixed(2)),
        Stock: p.stockQuantity,
      }))
    : [];

  const byCategory = inventory
    ? Object.entries(
        inventory.parts.reduce((acc, p) => {
          const cat = p.category || 'Uncategorized';
          if (!acc[cat]) acc[cat] = { value: 0, count: 0 };
          acc[cat].value += p.stockValue;
          acc[cat].count += p.stockQuantity;
          return acc;
        }, {})
      ).map(([name, d]) => ({ name, Value: Number(d.value.toFixed(2)), Units: d.count }))
        .sort((a, b) => b.Value - a.Value)
    : [];

  return (
    <div className="layout">
      <Sidebar />
      <div className="main-content">
        <div className="header"><h1>Reports</h1></div>

        {/* Tab switcher */}
        <div className="no-print" style={{ display: 'flex', gap: 8, marginBottom: 20, justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            {[['financial', 'Financial Reports'], ['inventory', 'Inventory Report']].map(([t, l]) => (
              <button key={t} className={`btn ${tab === t ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab(t)}>{l}</button>
            ))}
          </div>
          {(financial || inventory) && (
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
          )}
        </div>

        {/* ── FINANCIAL ── */}
        {tab === 'financial' && (
          <>
            <div className="card no-print">
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Report Type</label>
                  <select className="form-select" value={reportType} onChange={e => setReportType(e.target.value)} style={{ width: 160 }}>
                    <option value="daily">Daily</option>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Date</label>
                  <input className="form-input" type="date" value={reportDate} onChange={e => setReportDate(e.target.value)} style={{ width: 180 }} />
                </div>
                <button className="btn btn-primary" onClick={loadFinancial} disabled={loading}>Generate</button>
              </div>
            </div>

            {loading ? <div className="spinner" /> : financial && (
              <>
                {/* KPI cards */}
                <div className="stats-grid">
                  <div className="stat-card success">
                    <div className="stat-label">Total Revenue</div>
                    <div className="stat-value">NPR {financial.totalRevenue.toLocaleString('en-US', { maximumFractionDigits: 0 })}</div>
                  </div>
                  <div className="stat-card accent">
                    <div className="stat-label">Gross Profit</div>
                    <div className="stat-value">NPR {financial.grossProfit.toLocaleString('en-US', { maximumFractionDigits: 0 })}</div>
                  </div>
                  <div className="stat-card danger">
                    <div className="stat-label">Purchase Cost</div>
                    <div className="stat-value">NPR {financial.totalPurchaseCost.toLocaleString('en-US', { maximumFractionDigits: 0 })}</div>
                  </div>
                  <div className="stat-card warning">
                    <div className="stat-label">Total Discounts</div>
                    <div className="stat-value">NPR {financial.totalDiscount.toLocaleString('en-US', { maximumFractionDigits: 0 })}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Sales Count</div>
                    <div className="stat-value">{financial.totalSalesCount}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Profit Margin</div>
                    <div className="stat-value" style={{ color: profitMargin >= 0 ? 'var(--success)' : 'var(--danger)' }}>{profitMargin}%</div>
                  </div>
                </div>

                {chartData.length > 0 && (
                  <>
                    {/* Revenue / Cost / Profit bar */}
                    <div className="card">
                      <div className="card-title">Revenue, Cost & Profit</div>
                      <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={chartData} barGap={2}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                          <XAxis dataKey="date" fontSize={10} tick={{ fill: '#8b90a7' }} />
                          <YAxis fontSize={10} tick={{ fill: '#8b90a7' }} tickFormatter={v => `NPR ${v >= 1000 ? (v/1000).toFixed(0)+'k' : v}`} />
                          <Tooltip content={<ChartTooltip />} />
                          <Legend wrapperStyle={{ fontSize: 12 }} />
                          <Bar dataKey="Revenue" fill="#7c6ff7" radius={[3,3,0,0]} />
                          <Bar dataKey="Cost"    fill="#f43f5e" radius={[3,3,0,0]} />
                          <Bar dataKey="Profit"  fill="#22c55e" radius={[3,3,0,0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Two-column: Profit trend + Daily sales volume */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 18 }}>
                      <div className="card" style={{ marginBottom: 0 }}>
                        <div className="card-title">Profit Trend</div>
                        <ResponsiveContainer width="100%" height={220}>
                          <AreaChart data={chartData}>
                            <defs>
                              <linearGradient id="profitGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%"  stopColor="#22c55e" stopOpacity={0.15} />
                                <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                            <XAxis dataKey="date" fontSize={10} tick={{ fill: '#8b90a7' }} />
                            <YAxis fontSize={10} tick={{ fill: '#8b90a7' }} tickFormatter={v => `NPR ${v >= 1000 ? (v/1000).toFixed(0)+'k' : v}`} />
                            <Tooltip content={<ChartTooltip />} />
                            <Area type="monotone" dataKey="Profit" stroke="#22c55e" strokeWidth={2} fill="url(#profitGrad)" dot={{ r: 3 }} />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>

                      <div className="card" style={{ marginBottom: 0 }}>
                        <div className="card-title">Daily Sales Volume</div>
                        <ResponsiveContainer width="100%" height={220}>
                          <LineChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                            <XAxis dataKey="date" fontSize={10} tick={{ fill: '#8b90a7' }} />
                            <YAxis fontSize={10} tick={{ fill: '#8b90a7' }} allowDecimals={false} />
                            <Tooltip content={<ChartTooltip />} />
                            <Line type="monotone" dataKey="Sales" stroke="#2dd4bf" strokeWidth={2} dot={{ r: 4, fill: '#2dd4bf' }} activeDot={{ r: 6 }} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Daily summary table */}
                    <div className="card">
                      <div className="card-title">Daily Breakdown</div>
                      <div className="table-wrapper">
                        <table>
                          <thead><tr><th>Date</th><th>Sales</th><th>Revenue</th><th>Purchase Cost</th><th>Profit</th></tr></thead>
                          <tbody>
                            {chartData.map(d => (
                              <tr key={d.date}>
                                <td>{d.date}</td>
                                <td>{d.Sales}</td>
                                <td style={{ color: 'var(--primary)', fontWeight: 500 }}>NPR {d.Revenue.toLocaleString()}</td>
                                <td style={{ color: 'var(--danger)' }}>NPR {d.Cost.toLocaleString()}</td>
                                <td style={{ color: d.Profit >= 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>NPR {d.Profit.toLocaleString()}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                )}

                {chartData.length === 0 && (
                  <div className="card"><div className="empty-state"><h3>No data for selected period</h3></div></div>
                )}
              </>
            )}
          </>
        )}

        {/* ── INVENTORY ── */}
        {tab === 'inventory' && (
          loading ? <div className="spinner" /> : inventory && (
            <>
              {/* KPI cards */}
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-label">Total Parts</div>
                  <div className="stat-value">{inventory.totalParts}</div>
                </div>
                <div className="stat-card warning">
                  <div className="stat-label">Low Stock</div>
                  <div className="stat-value">{inventory.lowStockParts}</div>
                </div>
                <div className="stat-card danger">
                  <div className="stat-label">Out of Stock</div>
                  <div className="stat-value">{inventory.outOfStockParts}</div>
                </div>
                <div className="stat-card success">
                  <div className="stat-label">Inventory Value</div>
                  <div className="stat-value">NPR {inventory.totalInventoryValue.toLocaleString('en-US', { maximumFractionDigits: 0 })}</div>
                </div>
              </div>

              {/* Row: Status pie + Category value bar */}
              <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 16, marginBottom: 18 }}>
                <div className="card" style={{ marginBottom: 0 }}>
                  <div className="card-title">Stock Status</div>
                  <ResponsiveContainer width="100%" height={180}>
                    <PieChart>
                      <Pie data={stockStatusData} cx="50%" cy="50%" outerRadius={70} dataKey="value"
                        label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`} labelLine={false} fontSize={11}>
                        {stockStatusData.map(d => <Cell key={d.name} fill={PIE_STATUS_COLORS[d.name]} />)}
                      </Pie>
                      <Tooltip formatter={(v, name) => [v + ' parts', name]} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {stockStatusData.map(d => (
                      <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                        <span style={{ width: 10, height: 10, borderRadius: 2, background: PIE_STATUS_COLORS[d.name], flexShrink: 0 }} />
                        <span style={{ flex: 1, color: 'var(--text-muted)' }}>{d.name}</span>
                        <strong>{d.value}</strong>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="card" style={{ marginBottom: 0 }}>
                  <div className="card-title">Stock Value by Category</div>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={byCategory} layout="vertical" margin={{ left: 0, right: 40 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
                      <XAxis type="number" fontSize={10} tick={{ fill: '#8b90a7' }} tickFormatter={v => `NPR ${v >= 1000 ? (v/1000).toFixed(1)+'k' : v}`} />
                      <YAxis type="category" dataKey="name" fontSize={11} tick={{ fill: '#e8eaf0' }} width={90} />
                      <Tooltip content={<ChartTooltip />} />
                      <Bar dataKey="Value" fill="#7c6ff7" radius={[0,3,3,0]}
                        label={{ position: 'right', fontSize: 10, fill: '#8b90a7', formatter: v => `NPR ${v >= 1000 ? (v/1000).toFixed(1)+'k' : v}` }} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Top 10 by stock value */}
              <div className="card">
                <div className="card-title">Top 10 Parts by Stock Value</div>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={topByValue} layout="vertical" margin={{ left: 0, right: 60 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
                    <XAxis type="number" fontSize={10} tick={{ fill: '#8b90a7' }} tickFormatter={v => `NPR ${v >= 1000 ? (v/1000).toFixed(1)+'k' : v}`} />
                    <YAxis type="category" dataKey="name" fontSize={11} tick={{ fill: '#e8eaf0' }} width={110} />
                    <Tooltip content={<ChartTooltip />} />
                    <Bar dataKey="Value" fill="#2dd4bf" radius={[0,3,3,0]}
                      label={{ position: 'right', fontSize: 10, fill: '#8b90a7', formatter: v => `NPR ${v.toLocaleString()}` }} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Full parts table */}
              <div className="card">
                <div className="card-title">All Parts — Stock Details</div>
                <div className="table-wrapper">
                  <table>
                    <thead><tr><th>Part Name</th><th>Category</th><th>Stock</th><th>Unit Price</th><th>Stock Value</th><th>Status</th></tr></thead>
                    <tbody>
                      {inventory.parts.map(p => (
                        <tr key={p.id}>
                          <td><strong>{p.name}</strong></td>
                          <td>{p.category || '—'}</td>
                          <td>{p.stockQuantity}</td>
                          <td>NPR {p.price.toFixed(2)}</td>
                          <td>NPR {p.stockValue.toFixed(2)}</td>
                          <td>
                            <span className={`badge ${
                              p.stockStatus === 'In Stock'     ? 'badge-success' :
                              p.stockStatus === 'Low Stock'    ? 'badge-warning' : 'badge-danger'
                            }`}>{p.stockStatus}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )
        )}
      </div>
    </div>
  );
};

export default Reports;
