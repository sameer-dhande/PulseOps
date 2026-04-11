import { useState } from 'react';
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, ScatterChart, Scatter,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, Radar, Cell
} from 'recharts';
import { TrendingUp, TrendingDown, Calendar } from 'lucide-react';

const RANGES = ['24h', '7d', '30d', '90d'];

const hourly = Array.from({ length: 24 }, (_, i) => ({
  hour: `${String(i).padStart(2, '0')}:00`,
  p50:  50 + Math.sin(i * 0.5) * 20 + Math.random() * 15,
  p95:  90 + Math.sin(i * 0.5) * 30 + Math.random() * 20,
  p99:  120 + Math.sin(i * 0.5) * 40 + Math.random() * 25,
}));

const errorRateData = [
  { day: 'Mon', rate: 0.08 }, { day: 'Tue', rate: 0.12 }, { day: 'Wed', rate: 0.05 },
  { day: 'Thu', rate: 0.19 }, { day: 'Fri', rate: 0.14 }, { day: 'Sat', rate: 0.03 }, { day: 'Sun', rate: 0.02 },
];

const heatmapHours = ['00', '04', '08', '12', '16', '20'];
const heatmapServices = ['ML-Svc', 'Alert-Svc', 'DB-Svc', 'API-GW', 'Auth-Svc'];
const heatData = heatmapServices.map(svc => ({
  svc,
  ...Object.fromEntries(heatmapHours.map(h => [h, Math.floor(Math.random() * 100)])),
}));

function heatColor(v) {
  if (v < 20) return '#10b981';
  if (v < 50) return '#f59e0b';
  if (v < 80) return '#f97316';
  return '#ef4444';
}

const anomalyData = Array.from({ length: 14 }, (_, i) => ({
  day: `Apr ${i + 1}`,
  detected: Math.floor(Math.random() * 8),
  resolved: Math.floor(Math.random() * 7),
  mtta: Math.floor(Math.random() * 20) + 5,
}));

const radarMetrics = [
  { subject: 'Availability',  A: 99, fullMark: 100 },
  { subject: 'Latency',       A: 84, fullMark: 100 },
  { subject: 'Error Budget',  A: 92, fullMark: 100 },
  { subject: 'Throughput',    A: 78, fullMark: 100 },
  { subject: 'MTTR',          A: 88, fullMark: 100 },
  { subject: 'Saturation',    A: 71, fullMark: 100 },
];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'rgba(13,17,23,0.97)', border: '1px solid rgba(99,102,241,0.3)', borderRadius: 12, padding: '10px 14px' }}>
      {label && <p style={{ color: 'var(--text-muted)', fontSize: 11, marginBottom: 6 }}>{label}</p>}
      {payload.map(p => (
        <p key={p.name} style={{ color: p.color, fontSize: 12, fontWeight: 500 }}>
          {p.name}: <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{typeof p.value === 'number' ? p.value.toFixed(2) : p.value}</span>
        </p>
      ))}
    </div>
  );
};

export default function Analytics() {
  const [range, setRange] = useState('24h');

  return (
    <div>
      {/* Range selector */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
        <div className="card" style={{ display: 'inline-flex', padding: 4, gap: 4, borderRadius: 14 }}>
          {RANGES.map(r => (
            <button
              key={r}
              onClick={() => setRange(r)}
              style={{
                padding: '7px 18px', borderRadius: 10, fontSize: 12, fontWeight: 500, cursor: 'pointer',
                background: range === r ? 'rgba(99,102,241,0.25)' : 'transparent',
                border: range === r ? '1px solid rgba(99,102,241,0.4)' : '1px solid transparent',
                color: range === r ? 'var(--text-primary)' : 'var(--text-muted)',
                transition: 'all 0.2s ease', fontFamily: 'Inter, sans-serif',
              }}
            >
              {r}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-muted)' }}>
          <Calendar size={13} /> Apr 5, 2026 — Apr 11, 2026
        </div>
      </div>

      {/* SLO Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        {[
          { label: 'Availability SLO',  value: '99.94%', target: '99.9%',  ok: true,  sub: '0.06% budget used' },
          { label: 'Latency SLO (p95)', value: '187ms',  target: '<200ms', ok: true,  sub: '93.5% budget used' },
          { label: 'Error Rate SLO',    value: '0.08%',  target: '<0.1%',  ok: true,  sub: '80% budget used' },
          { label: 'MTTR',              value: '8.4min', target: '<15min', ok: true,  sub: 'Last 7 days avg' },
        ].map(({ label, value, target, ok, sub }) => (
          <div key={label} className="card" style={{ padding: '20px 22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
              <p style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>{label}</p>
              <span className={`badge badge-${ok ? 'success' : 'danger'}`}>{ok ? '✓ MET' : '✗ BREACH'}</span>
            </div>
            <p style={{ fontFamily: 'Outfit, sans-serif', fontSize: 28, fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>{value}</p>
            <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>Target: <span style={{ color: 'var(--text-secondary)' }}>{target}</span></p>
            <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{sub}</p>
          </div>
        ))}
      </div>

      {/* Latency percentile chart + Radar */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20, marginBottom: 20 }}>
        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>Latency Percentiles — 24h</h2>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 20 }}>p50, p95, p99 response times in milliseconds</p>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={hourly} margin={{ top: 5, right: 0, bottom: 0, left: -20 }}>
              <defs>
                {[['p50','#10b981'], ['p95','#f59e0b'], ['p99','#ef4444']].map(([k, c]) => (
                  <linearGradient key={k} id={`lg_p_${k}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor={c} stopOpacity={0.35} />
                    <stop offset="95%" stopColor={c} stopOpacity={0} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid stroke="rgba(99,102,241,0.06)" />
              <XAxis dataKey="hour" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} interval={3} />
              <YAxis  tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} unit="ms" />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-muted)' }} />
              <Area type="monotone" dataKey="p50" name="p50" stroke="#10b981" fill="url(#lg_p_p50)" strokeWidth={2} dot={false} />
              <Area type="monotone" dataKey="p95" name="p95" stroke="#f59e0b" fill="url(#lg_p_p95)" strokeWidth={2} dot={false} />
              <Area type="monotone" dataKey="p99" name="p99" stroke="#ef4444" fill="url(#lg_p_p99)" strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>Platform Scorecard</h2>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10 }}>Golden Signal coverage</p>
          <ResponsiveContainer width="100%" height={220}>
            <RadarChart data={radarMetrics} margin={{ top: 0, right: 20, bottom: 0, left: 20 }}>
              <PolarGrid stroke="rgba(99,102,241,0.12)" />
              <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
              <Radar name="Score" dataKey="A" stroke="#6366f1" fill="#6366f1" fillOpacity={0.2} strokeWidth={2} />
              <Tooltip contentStyle={{ background: 'rgba(13,17,23,0.97)', border: '1px solid rgba(99,102,241,0.3)', borderRadius: 10, fontSize: 12 }} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Error rate + Anomaly detection */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>Error Rate Trend</h2>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 20 }}>Daily error % — last 7 days</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={errorRateData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <CartesianGrid stroke="rgba(99,102,241,0.06)" />
              <XAxis dataKey="day" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} unit="%" />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="rate" name="Error Rate" radius={[6,6,0,0]}>
                {errorRateData.map((d, i) => <Cell key={i} fill={d.rate > 0.15 ? '#ef4444' : d.rate > 0.09 ? '#f59e0b' : '#10b981'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>Anomaly Detection Activity</h2>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 20 }}>Detected vs. resolved — last 14 days</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={anomalyData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <CartesianGrid stroke="rgba(99,102,241,0.06)" />
              <XAxis dataKey="day" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} interval={2} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-muted)' }} />
              <Bar dataKey="detected" name="Detected" fill="rgba(239,68,68,0.6)"  radius={[4,4,0,0]} />
              <Bar dataKey="resolved" name="Resolved" fill="rgba(16,185,129,0.6)" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Latency Heatmap */}
      <div className="card" style={{ padding: 24 }}>
        <h2 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>Latency Heatmap</h2>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 20 }}>Response time distribution by service and time window (0–100 scale)</p>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 500 }}>
            <thead>
              <tr>
                <th style={{ padding: '8px 12px', textAlign: 'left', fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Service</th>
                {heatmapHours.map(h => (
                  <th key={h} style={{ padding: '8px 12px', textAlign: 'center', fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>{h}:00</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {heatData.map(row => (
                <tr key={row.svc}>
                  <td style={{ padding: '8px 12px', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{row.svc}</td>
                  {heatmapHours.map(h => {
                    const v = row[h];
                    return (
                      <td key={h} style={{ padding: '6px 8px', textAlign: 'center' }}>
                        <div style={{
                          margin: '0 auto', width: 48, height: 28, borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center',
                          background: `${heatColor(v)}20`, border: `1px solid ${heatColor(v)}40`,
                          fontSize: 11, fontWeight: 600, color: heatColor(v),
                          fontFamily: 'JetBrains Mono, monospace',
                        }}>
                          {v}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>

          {/* Legend */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 16, justifyContent: 'flex-end' }}>
            {[['< 20', '#10b981'], ['20–50', '#f59e0b'], ['50–80', '#f97316'], ['> 80', '#ef4444']].map(([l, c]) => (
              <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 12, height: 12, borderRadius: 3, background: `${c}40`, border: `1px solid ${c}` }} />
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{l}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
