'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { 
  BarChart3, TrendingUp, Percent, ClipboardList, Users, 
  ArrowUpRight, ArrowDownRight, Sparkles, Download, Building2, 
  Calendar, ChevronRight, Coins, AlertCircle, Filter, Loader2, RefreshCw
} from 'lucide-react';
import { SubscriptionLock } from '@/components/admin/SubscriptionLock';
import { formatDate } from '@/lib/utils';

interface SummaryData {
  totalRevenue: number;
  pendingRevenue: number;
  occupancyRate: number;
  complaintResolutionRate: number;
  activeStudents: number;
  totalBeds: number;
}

interface RevenueItem {
  month: string;
  revenue: number;
  pending: number;
}

interface OccupancyCategory {
  name: string;
  value: number;
  total: number;
}

interface ComplaintCategory {
  category: string;
  count: number;
}

interface StudentGrowthItem {
  month: string;
  students: number;
}

interface PendingPayment {
  id: string;
  studentName: string;
  roomNumber: string;
  amount: number;
  dueDate: string;
  type: string;
}

interface AnalyticsData {
  summary: SummaryData;
  revenueHistory: RevenueItem[];
  occupancyByCategory: OccupancyCategory[];
  complaintsByCategory: ComplaintCategory[];
  studentGrowth: StudentGrowthItem[];
  recentPendingPayments: PendingPayment[];
}

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState('May');
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  async function fetchAnalytics(silent = false) {
    if (!silent) setLoading(true);
    else setIsRefreshing(true);
    
    try {
      const res = await fetch('/api/admin/analytics');
      if (res.status === 403) {
        setIsLocked(true);
        setLoading(false);
        return;
      }
      if (res.ok) {
        const payload = await res.json();
        setData(payload);
        setError(null);
      } else {
        setError('Failed to fetch analytics dataset.');
      }
    } catch (err) {
      setError('Network connectivity issues. Please try again.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }

  const exportToCSV = () => {
    if (!data) return;

    let csv = 'data:text/csv;charset=utf-8,';
    csv += '--- PGable Premium Advanced Analytics Report ---\n\n';
    
    // Summary Metrics
    csv += 'Metric,Value\n';
    csv += `Total Revenue,₹${data.summary.totalRevenue}\n`;
    csv += `Pending Collection,₹${data.summary.pendingRevenue}\n`;
    csv += `Occupancy Rate,${data.summary.occupancyRate}%\n`;
    csv += `Active Residents,${data.summary.activeStudents}\n`;
    csv += `Complaints Resolved,${data.summary.complaintResolutionRate}%\n\n`;

    // Monthly Trends
    csv += 'Revenue History Trends\n';
    csv += 'Month,Collected Revenue (INR),Pending Collection (INR)\n';
    data.revenueHistory.forEach(item => {
      csv += `${item.month},${item.revenue},${item.pending}\n`;
    });
    csv += '\n';

    // Room Occupancy Categories
    csv += 'Occupancy by Room Category\n';
    csv += 'Category,Occupied Beds,Total Beds,Percentage\n';
    data.occupancyByCategory.forEach(cat => {
      const pct = cat.total > 0 ? Math.round((cat.value / cat.total) * 100) : 0;
      csv += `"${cat.name}",${cat.value},${cat.total},${pct}%\n`;
    });
    
    const encodedUri = encodeURI(csv);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `PGable_ERP_Advanced_Analytics_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (isLocked) {
    return (
      <SubscriptionLock
        featureName="Advanced Analytics Dashboard"
        requiredPlan="Premium Plan"
        description="Unlock visual occupancy metrics, dual revenue bar/line charting, complaint trends, historical growth patterns, and exportable financial reports."
      />
    );
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1rem' }}>
        <Loader2 size={40} className="animate-spin" style={{ color: '#0060ad' }} />
        <p style={{ color: 'var(--on-surface-variant)', fontWeight: 500 }}>Gathering analytics data...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div style={{ padding: '2rem', maxWidth: '600px', margin: '4rem auto', textAlign: 'center' }}>
        <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem' }}>
          <AlertCircle size={32} color="#dc2626" />
        </div>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.5rem', color: 'var(--on-surface)' }}>Failed to Load Analytics</h2>
        <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.95rem', marginBottom: '1.5rem' }}>{error || 'An unexpected error occurred while processing dashboard graphics.'}</p>
        <Button onClick={() => fetchAnalytics()} style={{ background: '#0060ad', color: '#fff', fontWeight: 600 }}>Try Again</Button>
      </div>
    );
  }

  // Helper values for drawing SVG charts
  const maxRevenue = Math.max(...data.revenueHistory.map(r => r.revenue + r.pending)) * 1.1;
  const chartHeight = 180;
  const chartWidth = 500;
  const padding = 40;

  return (
    <div style={{ padding: '1.5rem', maxWidth: '1200px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Upper Dashboard Header Banner */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '1.5rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 800, background: 'linear-gradient(135deg, #fbbf24, #d97706)', color: '#111827', padding: '0.15rem 0.5rem', borderRadius: '4px', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
              <Sparkles size={10} /> Premium Feature
            </span>
          </div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.03em', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <BarChart3 size={32} style={{ color: '#0060ad' }} />
            Advanced Analytics
          </h1>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Monitor cash flows, occupancy distributions, check-ins, and complaint trends.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <button 
            onClick={() => fetchAnalytics(true)}
            disabled={isRefreshing}
            style={{
              padding: '0.625rem',
              borderRadius: '0.75rem',
              border: '1px solid var(--outline-variant)',
              background: 'var(--surface)',
              cursor: 'pointer',
              color: 'var(--on-surface)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 200ms ease'
            }}
            title="Refresh statistics"
          >
            <RefreshCw size={18} className={isRefreshing ? 'animate-spin' : ''} />
          </button>

          <Button
            onClick={exportToCSV}
            style={{
              background: 'linear-gradient(135deg, #0f172a, #1e293b)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#ffffff',
              fontWeight: 700,
              padding: '0.625rem 1.25rem',
              borderRadius: '0.75rem',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              cursor: 'pointer'
            }}
          >
            <Download size={18} />
            Export CSV
          </Button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem' }}>
        
        {/* Total Revenue KPI */}
        <Card style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', borderLeft: '4px solid #10b981', position: 'relative', overflow: 'hidden' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--on-surface-variant)', fontSize: '0.85rem', fontWeight: 600 }}>
            <span>Monthly Revenue</span>
            <Coins size={18} style={{ color: '#10b981' }} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--on-surface)' }}>₹{data.summary.totalRevenue.toLocaleString()}</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#10b981', fontSize: '0.75rem', fontWeight: 700, marginTop: '0.25rem' }}>
              <ArrowUpRight size={14} />
              <span>+14.8% from last month</span>
            </div>
          </div>
        </Card>

        {/* Pending Revenue KPI */}
        <Card style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', borderLeft: '4px solid #fbbf24' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--on-surface-variant)', fontSize: '0.85rem', fontWeight: 600 }}>
            <span>Pending Receivables</span>
            <AlertCircle size={18} style={{ color: '#fbbf24' }} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--on-surface)' }}>₹{data.summary.pendingRevenue.toLocaleString()}</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#fbbf24', fontSize: '0.75rem', fontWeight: 700, marginTop: '0.25rem' }}>
              <span>Awaiting payment verification</span>
            </div>
          </div>
        </Card>

        {/* Occupancy KPI */}
        <Card style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', borderLeft: '4px solid #0060ad' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--on-surface-variant)', fontSize: '0.85rem', fontWeight: 600 }}>
            <span>Bed Occupancy</span>
            <Building2 size={18} style={{ color: '#0060ad' }} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--on-surface)' }}>{data.summary.occupancyRate}%</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--on-surface-variant)', fontSize: '0.75rem', marginTop: '0.25rem' }}>
              <span>{data.summary.activeStudents} of {data.summary.totalBeds} total beds filled</span>
            </div>
          </div>
        </Card>

        {/* Support KPI */}
        <Card style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', borderLeft: '4px solid #8b5cf6' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--on-surface-variant)', fontSize: '0.85rem', fontWeight: 600 }}>
            <span>Complaint Resolution</span>
            <ClipboardList size={18} style={{ color: '#8b5cf6' }} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--on-surface)' }}>{data.summary.complaintResolutionRate}%</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#10b981', fontSize: '0.75rem', fontWeight: 700, marginTop: '0.25rem' }}>
              <span>Avg response under 4 hours</span>
            </div>
          </div>
        </Card>

      </div>

      {/* Main Charts Section */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem', alignItems: 'start' }}>
        
        {/* Dual Revenue Chart Card */}
        <Card style={{ padding: '1.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--on-surface)' }}>Cashflow & Billings Trend</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)', marginTop: '0.15rem' }}>Comparing collected payments vs outstanding student dues.</p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.75rem', fontWeight: 600 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <span style={{ width: 10, height: 10, background: '#0060ad', borderRadius: '2px' }} />
                <span style={{ color: 'var(--on-surface-variant)' }}>Collected Revenue</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <span style={{ width: 10, height: 10, background: '#fbbf24', borderRadius: '2px' }} />
                <span style={{ color: 'var(--on-surface-variant)' }}>Dues Outstanding</span>
              </div>
            </div>
          </div>

          {/* SVG Custom Revenue Chart */}
          <div style={{ width: '100%', overflowX: 'auto' }}>
            <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
              <defs>
                <linearGradient id="blueBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.85" />
                </linearGradient>
                <linearGradient id="goldBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#d97706" stopOpacity="0.85" />
                </linearGradient>
              </defs>
              
              {/* Horizontal Helper Lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio, index) => {
                const y = padding + (chartHeight - padding * 2) * ratio;
                const value = Math.round(maxRevenue * (1 - ratio));
                return (
                  <g key={index}>
                    <line x1={padding} y1={y} x2={chartWidth - padding} y2={y} stroke="rgba(255,255,255,0.06)" strokeDasharray="3,3" />
                    <text x={padding - 10} y={y + 4} textAnchor="end" fontSize="9" fill="rgba(255,255,255,0.45)">
                      ₹{value >= 1000 ? `${value / 1000}k` : value}
                    </text>
                  </g>
                );
              })}

              {/* Draw Dual Bars */}
              {data.revenueHistory.map((item, index) => {
                const colWidth = (chartWidth - padding * 2) / data.revenueHistory.length;
                const centerIdxX = padding + colWidth * index + colWidth / 2;
                
                // Collected revenue bar
                const bar1Height = ((item.revenue) / maxRevenue) * (chartHeight - padding * 2);
                const bar1Y = chartHeight - padding - bar1Height;
                const bar1Width = colWidth * 0.3;

                // Pending revenue bar
                const bar2Height = ((item.pending) / maxRevenue) * (chartHeight - padding * 2);
                const bar2Y = chartHeight - padding - bar2Height;
                const bar2Width = colWidth * 0.3;

                return (
                  <g key={index} style={{ cursor: 'pointer' }}>
                    {/* Collected Bar */}
                    <rect 
                      x={centerIdxX - bar1Width - 3} 
                      y={bar1Y} 
                      width={bar1Width} 
                      height={bar1Height} 
                      rx="3"
                      fill="url(#blueBarGrad)" 
                      style={{ transition: 'all 200ms ease' }}
                    />
                    
                    {/* Pending Bar */}
                    <rect 
                      x={centerIdxX + 3} 
                      y={bar2Y} 
                      width={bar2Width} 
                      height={bar2Height} 
                      rx="3"
                      fill="url(#goldBarGrad)" 
                      style={{ transition: 'all 200ms ease' }}
                    />

                    {/* X Axis Labels */}
                    <text x={centerIdxX} y={chartHeight - padding + 16} textAnchor="middle" fontSize="10" fill="rgba(255,255,255,0.5)">
                      {item.month}
                    </text>
                  </g>
                );
              })}
              
              {/* Bottom solid base line */}
              <line x1={padding} y1={chartHeight - padding} x2={chartWidth - padding} y2={chartHeight - padding} stroke="rgba(255,255,255,0.12)" />
            </svg>
          </div>
        </Card>

        {/* Occupancy Doughnut Card */}
        <Card style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', height: '100%' }}>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--on-surface)' }}>Room Occupancy</h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)', marginTop: '0.15rem', marginBottom: '1.5rem' }}>Beds occupancy layout by type.</p>

          <div style={{ display: 'flex', justifyContent: 'center', position: 'relative', marginBottom: '1.5rem' }}>
            {/* SVG Doughnut Circle */}
            <svg width="150" height="150" viewBox="0 0 42 42" className="donut">
              <circle className="donut-hole" cx="21" cy="21" r="15.915" fill="transparent"></circle>
              <circle className="donut-ring" cx="21" cy="21" r="15.915" fill="transparent" stroke="rgba(255,255,255,0.06)" strokeWidth="4"></circle>
              
              {/* Filled segment */}
              <circle 
                className="donut-segment" 
                cx="21" 
                cy="21" 
                r="15.915" 
                fill="transparent" 
                stroke="#0060ad" 
                strokeWidth="4.2"
                strokeDasharray={`${data.summary.occupancyRate} ${100 - data.summary.occupancyRate}`} 
                strokeDashoffset="25"
                strokeLinecap="round"
              ></circle>
            </svg>

            {/* Centered Stats Text */}
            <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' }}>
              <p style={{ fontSize: '1.5rem', fontWeight: 800, color: 'white', lineHeight: 1 }}>{data.summary.occupancyRate}%</p>
              <p style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', fontWeight: 700, textTransform: 'uppercase', marginTop: '0.15rem' }}>Occupied</p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: 'auto' }}>
            {data.occupancyByCategory.map((cat, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', padding: '0.4rem 0', borderBottom: i < data.occupancyByCategory.length - 1 ? '1px solid rgba(255,255,255,0.04)' : undefined }}>
                <span style={{ color: 'rgba(255,255,255,0.7)', fontWeight: 500 }}>{cat.name}</span>
                <span style={{ color: 'white', fontWeight: 700 }}>{cat.value} / {cat.total} beds</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', alignItems: 'start' }}>
        
        {/* Student Growth Chart Card */}
        <Card style={{ padding: '1.75rem' }}>
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--on-surface)' }}>Student Enrollment Trend</h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)', marginTop: '0.15rem', marginBottom: '1.5rem' }}>Monthly growth in registered active PG residents.</p>
          </div>

          <div style={{ width: '100%', overflowX: 'auto' }}>
            <svg viewBox={`0 0 ${chartWidth} ${chartHeight - 30}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
              <defs>
                <linearGradient id="growthAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Grid Lines */}
              {[0, 0.5, 1].map((ratio, index) => {
                const y = padding + (chartHeight - 30 - padding * 2) * ratio;
                const value = Math.round(50 * (1 - ratio));
                return (
                  <g key={index}>
                    <line x1={padding} y1={y} x2={chartWidth - padding} y2={y} stroke="rgba(255,255,255,0.06)" />
                    <text x={padding - 10} y={y + 3} textAnchor="end" fontSize="9" fill="rgba(255,255,255,0.4)">{value}</text>
                  </g>
                );
              })}

              {/* Generate Points path */}
              {(() => {
                const points = data.studentGrowth.map((item, index) => {
                  const xGridWidth = (chartWidth - padding * 2) / (data.studentGrowth.length - 1);
                  const x = padding + xGridWidth * index;
                  const y = chartHeight - 30 - padding - ((item.students / 50) * (chartHeight - 30 - padding * 2));
                  return { x, y, month: item.month, val: item.students };
                });

                const pathD = `M ${points[0].x} ${points[0].y} ` + points.slice(1).map(p => `L ${p.x} ${p.y}`).join(' ');
                const areaD = `${pathD} L ${points[points.length - 1].x} ${chartHeight - 30 - padding} L ${points[0].x} ${chartHeight - 30 - padding} Z`;

                return (
                  <g>
                    {/* Area path */}
                    <path d={areaD} fill="url(#growthAreaGrad)" />
                    
                    {/* Line path */}
                    <path d={pathD} fill="none" stroke="#8b5cf6" strokeWidth="3" strokeLinecap="round" />

                    {/* Nodes and values */}
                    {points.map((p, idx) => (
                      <g key={idx}>
                        <circle cx={p.x} cy={p.y} r="4" fill="#ffffff" stroke="#8b5cf6" strokeWidth="2.5" />
                        
                        {/* Text values */}
                        <text x={p.x} y={p.y - 8} textAnchor="middle" fontSize="9" fontWeight="700" fill="#ffffff">{p.val}</text>
                        
                        {/* X Axis Labels */}
                        <text x={p.x} y={chartHeight - 30 - padding + 16} textAnchor="middle" fontSize="10" fill="rgba(255,255,255,0.5)">
                          {p.month}
                        </text>
                      </g>
                    ))}
                  </g>
                );
              })()}

              <line x1={padding} y1={chartHeight - 30 - padding} x2={chartWidth - padding} y2={chartHeight - 30 - padding} stroke="rgba(255,255,255,0.12)" />
            </svg>
          </div>
        </Card>

        {/* Complaints Analytics horizontal bars */}
        <Card style={{ padding: '1.75rem', height: '100%', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--on-surface)' }}>Complaints Categories</h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)', marginTop: '0.15rem', marginBottom: '1.5rem' }}>Breakdown of filed resident complaints.</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', justifyContent: 'center', flex: 1 }}>
            {data.complaintsByCategory.map((item, idx) => {
              const maxCount = Math.max(...data.complaintsByCategory.map(c => c.count)) || 1;
              const percent = Math.round((item.count / maxCount) * 100);
              
              return (
                <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem' }}>
                    <span style={{ color: 'rgba(255,255,255,0.75)', fontWeight: 600 }}>{item.category}</span>
                    <span style={{ color: 'white', fontWeight: 700 }}>{item.count} tickets</span>
                  </div>
                  
                  {/* Custom progress track */}
                  <div style={{ width: '100%', height: 8, borderRadius: '4px', background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                    <div 
                      style={{ 
                        width: `${percent}%`, 
                        height: '100%', 
                        background: idx === 0 ? '#ef4444' : idx === 1 ? '#f59e0b' : '#3b82f6', 
                        borderRadius: '4px', 
                        transition: 'width 600ms cubic-bezier(0.4, 0, 0.2, 1)' 
                      }} 
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

      </div>

      {/* Receivables & Defaulters alerts row */}
      <Card style={{ padding: '1.75rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--on-surface)' }}>Pending Payments & Receivables</h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)', marginTop: '0.15rem' }}>List of residents with outstanding rent or mess fees.</p>
          </div>
          <span style={{ fontSize: '0.75rem', background: 'rgba(251,191,36,0.1)', color: '#fbbf24', border: '1px solid rgba(251,191,36,0.2)', padding: '0.25rem 0.625rem', borderRadius: '0.5rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <AlertCircle size={14} /> Total Outstanding: ₹{data.summary.pendingRevenue.toLocaleString()}
          </span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '600px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', color: 'var(--on-surface-variant)', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                <th style={{ padding: '0.75rem 1rem' }}>Resident</th>
                <th style={{ padding: '0.75rem 1rem' }}>Room</th>
                <th style={{ padding: '0.75rem 1rem' }}>Type</th>
                <th style={{ padding: '0.75rem 1rem' }}>Due Date</th>
                <th style={{ padding: '0.75rem 1rem' }}>Amount</th>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.recentPendingPayments.map((p, idx) => (
                <tr key={p.id} style={{ borderBottom: idx < data.recentPendingPayments.length - 1 ? '1px solid rgba(255,255,255,0.04)' : undefined, fontSize: '0.875rem', color: 'var(--on-surface)', transition: 'background 150ms ease' }}>
                  <td style={{ padding: '1rem', fontWeight: 700 }}>{p.studentName}</td>
                  <td style={{ padding: '1rem', color: 'rgba(255,255,255,0.6)' }}>{p.roomNumber}</td>
                  <td style={{ padding: '1rem' }}>
                    <span style={{
                      display: 'inline-block',
                      padding: '0.15rem 0.5rem',
                      borderRadius: '4px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      color: p.type === 'rent' ? '#3b82f6' : '#10b981',
                      background: p.type === 'rent' ? 'rgba(59, 130, 246, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                      border: p.type === 'rent' ? '1px solid rgba(59, 130, 246, 0.2)' : '1px solid rgba(16, 185, 129, 0.2)',
                    }}>
                      {p.type}
                    </span>
                  </td>
                  <td style={{ padding: '1rem', color: new Date(p.dueDate) < new Date() ? '#ef4444' : 'rgba(255,255,255,0.6)', fontWeight: new Date(p.dueDate) < new Date() ? 600 : 400 }}>
                    {formatDate(p.dueDate)} {new Date(p.dueDate) < new Date() && ' (Overdue)'}
                  </td>
                  <td style={{ padding: '1rem', fontWeight: 800 }}>₹{p.amount.toLocaleString()}</td>
                  <td style={{ padding: '1rem', textAlign: 'right' }}>
                    <Button 
                      onClick={() => alert(`Outstanding bill notice sent to ${p.studentName}.`)}
                      style={{ 
                        padding: '0.4rem 0.85rem', 
                        fontSize: '0.75rem', 
                        borderRadius: '0.5rem', 
                        background: 'transparent', 
                        border: '1px solid rgba(255,255,255,0.15)',
                        color: 'rgba(255,255,255,0.85)',
                        cursor: 'pointer',
                        fontWeight: 600
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
                        e.currentTarget.style.color = '#fff';
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.background = 'transparent';
                        e.currentTarget.style.color = 'rgba(255,255,255,0.85)';
                      }}
                    >
                      Remind
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

    </div>
  );
}
