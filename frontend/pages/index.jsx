import { useState, useEffect } from 'react';
import {
  AreaChart, Area, LineChart, Line, BarChart, Bar,
  PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, ComposedChart
} from 'recharts';
import { TrendingUp, TrendingDown, Zap, AlertTriangle, CheckCircle2, Clock, Activity, Server, Cpu, Database } from 'lucide-react';

// ── Simulation helpers ──────────────────────────────────────────────────────
function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function generateTimeSeries(n = 20) {
  return Array.from({ length: n }, (_, i) => {
    const h = String(Math.floor((i / n) * 24)).padStart(2, '0');
    return {
      time: `${h}:00`,
      ml:    rand(110, 280),
      alert: rand(140, 320),
      db:    rand(90,  200),
      mem:   rand(40,  85),
      cpu:   rand(20,  60),
    };
  });
}

const COLORS = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981'];

const requestData = [
  { service: 'ML-Svc',    requests: 14200, errors: 42, p99: 210 },
  { service: 'Alert-Svc', requests: 9800,  errors: 29, p99: 148 },
  { service: 'DB-Svc',    requests: 31000, errors: 18, p99: 64 },
  { service: 'API-GW',    requests: 52000, errors: 105,p99: 180 },
  { service: 'Auth-Svc',  requests: 18000, errors: 8,  p99: 95 },
];

const pieData = [
  { name: 'ML Service',   value: 35 },
  { name: 'Alert Service',value: 22 },
  { name: 'Database',     value: 28 },
  { name: 'System',       value: 15 },
];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'rgba(13,17,23,0.97)', border: '1px solid rgba(99,102,241,0.3)', borderRadius: 12, padding: '10px 14px' }}>
      {label && <p style={{ color: 'var(--text-muted)', fontSize: 11, marginBottom: 6 }}>{label}</p>}
      {payload.map(p => (
        <p key={p.name} style={{ color: p.color, fontSize: 12, fontWeight: 500 }}>
          {p.name}: <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{p.value}{p.name === 'p99' ? 'ms' : ''}</span>
        </p>
      ))}
    </div>
  );
};

function StatCard({ title, value, sub, icon: Icon, trend, color }) {
  const isPositive = trend >= 0;
  return (
    <div className="card" style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 12, position: 'relative', overflow: 'hidden' }}>
      {/* BG glow */}
      <div style={{ position: 'absolute', width: 120, height: 120, borderRadius: '50%', background: `radial-gradient(circle, ${color}14 0%, transparent 70%)`, top: -30, right: -30, pointerEvents: 'none' }} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ width: 40, height: 40, borderRadius: 12, background: `${color}18`, border: `1px solid ${color}30`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={18} style={{ color }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600, color: isPositive ? '#10b981' : '#ef4444' }}>
          {isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          {Math.abs(trend)}%
        </div>
      </div>
      <div>
        <p style={{ fontSize: 28, fontWeight: 800, fontFamily: 'Outfit, sans-serif', color: 'var(--text-primary)', lineHeight: 1 }}>{value}</p>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{title}</p>
      </div>
      {sub && <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: -4 }}>{sub}</p>}
    </div>
  );
}

function ServiceRow({ name, status, latency, requests, cpu }) {
  const sColor = status === 'healthy' ? '#10b981' : status === 'degraded' ? '#f59e0b' : '#ef4444';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '12px 16px', borderRadius: 12, background: 'rgba(15,23,42,0.4)', border: '1px solid var(--border-default)', transition: 'all 0.2s ease' }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(99,102,241,0.3)'; e.currentTarget.style.background = 'rgba(99,102,241,0.05)'; }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-default)'; e.currentTarget.style.background = 'rgba(15,23,42,0.4)'; }}
    >
      <div className={status === 'healthy' ? 'status-online' : status === 'degraded' ? '' : 'status-error'}
        style={status === 'degraded' ? { width: 8, height: 8, borderRadius: '50%', background: '#f59e0b', boxShadow: '0 0 6px #f59e0b', animation: 'pulse-dot 1.5s infinite' } : {}}
      />
      <p style={{ flex: 1, fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{name}</p>
      <span className={`badge badge-${status === 'healthy' ? 'success' : status === 'degraded' ? 'warning' : 'danger'}`}>{status}</span>
      <p style={{ width: 70, textAlign: 'right', fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'JetBrains Mono, monospace' }}>{latency}ms</p>
      <p style={{ width: 80, textAlign: 'right', fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'JetBrains Mono, monospace' }}>{(requests / 1000).toFixed(1)}K/s</p>
      <div style={{ width: 60 }}>
        <div style={{ height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${cpu}%`, background: cpu > 80 ? '#ef4444' : cpu > 60 ? '#f59e0b' : '#10b981', borderRadius: 2, transition: 'width 0.5s ease' }} />
        </div>
        <p style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2, textAlign: 'right' }}>{cpu}% CPU</p>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [series, setSeries] = useState(generateTimeSeries);
  const [tick, setTick] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const id = setInterval(() => {
      setSeries(prev => {
        const next = [...prev.slice(1), {
          time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
          ml:    rand(110, 280), alert: rand(140, 320), db: rand(90, 200),
          mem:   rand(40, 85),   cpu:   rand(20, 60),
        }];
        return next;
      });
      setTick(t => t + 1);
    }, 3000);
    return () => clearInterval(id);
  }, []);

  const last = series[series.length - 1];

  // Prevent hydration mismatch by not rendering dynamic content until mounted
  if (!mounted) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 40, height: 40, border: '3px solid rgba(99,102,241,0.2)', borderTop: '3px solid #6366f1', borderRadius: '50%', margin: '0 auto 16px', animation: 'spin 1s linear infinite' }} />
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* ── KPI Cards ──────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 18, marginBottom: 28 }}>
        <StatCard title="Avg Response Time" value={`${last.ml}ms`}        sub="p95 across all services" icon={Zap}           trend={-4.2}  color="#6366f1" />
        <StatCard title="Error Rate"         value={`${(tick%3===0?0.02:0.03).toFixed(2)}%`} sub="Last 1 hour window"    icon={AlertTriangle} trend={-12.1} color="#ef4444" />
        <StatCard title="Throughput"         value="52.4K"                 sub="Requests per second"    icon={Activity}      trend={8.3}   color="#10b981" />
        <StatCard title="Active Services"    value="9 / 9"                  sub="All phases operational" icon={CheckCircle2}  trend={0}     color="#06b6d4" />
      </div>

      {/* ── Charts Row 1 ───────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20, marginBottom: 20 }}>
        {/* Response Time Area Chart */}
        <div className="card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
            <div>
              <h2 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>Response Time — Live</h2>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Last 20 data points, updating every 3s</p>
            </div>
            <span className="badge badge-success">● Live</span>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={series} margin={{ top: 5, right: 0, bottom: 0, left: -20 }}>
              <defs>
                {[['ml','#6366f1'], ['alert','#8b5cf6'], ['db','#06b6d4']].map(([k, c]) => (
                  <linearGradient key={k} id={`lg_${k}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor={c} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={c} stopOpacity={0} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid stroke="rgba(99,102,241,0.06)" />
              <XAxis dataKey="time" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} interval={3} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-muted)' }} />
              <Area type="monotone" dataKey="ml"    name="ML Svc"    stroke="#6366f1" fill="url(#lg_ml)"    strokeWidth={2} dot={false} />
              <Area type="monotone" dataKey="alert" name="Alert Svc" stroke="#8b5cf6" fill="url(#lg_alert)" strokeWidth={2} dot={false} />
              <Area type="monotone" dataKey="db"    name="DB Svc"    stroke="#06b6d4" fill="url(#lg_db)"    strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* CPU Donut */}
        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>CPU Distribution</h2>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 16 }}>By service</p>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" paddingAngle={3}>
                {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip
                contentStyle={{ background: 'rgba(13,17,23,0.97)', border: '1px solid rgba(99,102,241,0.3)', borderRadius: 10, fontSize: 12 }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
            {pieData.map((d, i) => (
              <div key={d.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: COLORS[i] }} />
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{d.name}</span>
                </div>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'JetBrains Mono, monospace' }}>{d.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Charts Row 2 ───────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        {/* Request Volume Composed */}
        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>Request Volume & Errors</h2>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 20 }}>Per service — total requests vs error count</p>
          <ResponsiveContainer width="100%" height={210}>
            <ComposedChart data={requestData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <CartesianGrid stroke="rgba(99,102,241,0.06)" />
              <XAxis dataKey="service" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="left"  tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="right" orientation="right" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-muted)' }} />
              <Bar yAxisId="left"  dataKey="requests" name="Requests" fill="rgba(99,102,241,0.5)" radius={[6,6,0,0]} />
              <Line yAxisId="right" type="monotone" dataKey="errors" name="Errors" stroke="#ef4444" strokeWidth={2.5} dot={{ r: 4, fill: '#ef4444' }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Memory & CPU Lines */}
        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>Memory & CPU Utilization</h2>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 20 }}>System-wide moving averages</p>
          <ResponsiveContainer width="100%" height={210}>
            <LineChart data={series} margin={{ top: 5, right: 0, bottom: 0, left: -20 }}>
              <CartesianGrid stroke="rgba(99,102,241,0.06)" />
              <XAxis dataKey="time" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} interval={3} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-muted)' }} />
              <Line type="monotone" dataKey="mem" name="Memory %" stroke="#f59e0b" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="cpu" name="CPU %"    stroke="#10b981" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ── Service Health Table ────────────────────────── */}
      <div className="card" style={{ padding: 24, marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div>
            <h2 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>Service Health Monitor</h2>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Real-time status for all registered services</p>
          </div>
          <span className="badge badge-success">9 services</span>
        </div>
        {/* Header */}
        <div style={{ display: 'flex', gap: 16, padding: '6px 16px', marginBottom: 8 }}>
          <div style={{ width: 8 }} />
          <p style={{ flex: 1, fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>Service</p>
          <p style={{ width: 80, textAlign: 'right', fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>Status</p>
          <p style={{ width: 70, textAlign: 'right', fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>Latency</p>
          <p style={{ width: 80, textAlign: 'right', fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>RPS</p>
          <p style={{ width: 60, textAlign: 'right', fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>CPU</p>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <ServiceRow name="ML Anomaly Service"     status="healthy"  latency={last.ml}    requests={14200} cpu={rand(35, 55)} />
          <ServiceRow name="Alert Manager"           status="healthy"  latency={last.alert}  requests={9800}  cpu={rand(20, 38)} />
          <ServiceRow name="PostgreSQL"              status="healthy"  latency={last.db}     requests={31000} cpu={rand(25, 42)} />
          <ServiceRow name="Redis Cache"             status="healthy"  latency={12}         requests={52000} cpu={rand(5, 15)} />
          <ServiceRow name="Kafka Message Bus"       status="degraded" latency={220}        requests={18000} cpu={rand(60, 75)} />
          <ServiceRow name="API Gateway"             status="healthy"  latency={38}         requests={52000} cpu={rand(18, 30)} />
          <ServiceRow name="Auth Service"            status="healthy"  latency={95}         requests={18000} cpu={rand(10, 20)} />
          <ServiceRow name="Prometheus Exporter"    status="healthy"  latency={8}          requests={4200}  cpu={rand(4, 10)} />
          <ServiceRow name="OpenTelemetry Collector" status="healthy"  latency={14}         requests={8800}  cpu={rand(6, 16)} />
        </div>
      </div>

      {/* ── Recent Alerts ───────────────────────────────── */}
      <div className="card" style={{ padding: 24 }}>
        <h2 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 16 }}>Recent Alerts</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[
            { level: 'warning', msg: 'Kafka consumer lag exceeding threshold (15k messages)', svc: 'kafka',    time: '2 min ago' },
            { level: 'success', msg: 'ML model v2.4.1 deployed — p95 improved by 18%',       svc: 'ml-svc',   time: '18 min ago' },
            { level: 'info',    msg: 'Database backup completed — 4.2GB compressed',          svc: 'postgres', time: '1 hour ago' },
            { level: 'danger',  msg: 'Anomaly detected: unusual traffic from IP 10.0.3.14',   svc: 'api-gw',   time: '2 hours ago' },
          ].map(({ level, msg, svc, time }) => {
            const styles = {
              warning: { bg: 'rgba(245,158,11,0.08)',  border: 'rgba(245,158,11,0.25)',  dot: '#f59e0b' },
              success: { bg: 'rgba(16,185,129,0.08)',  border: 'rgba(16,185,129,0.25)',  dot: '#10b981' },
              info:    { bg: 'rgba(99,102,241,0.08)',  border: 'rgba(99,102,241,0.25)',  dot: '#6366f1' },
              danger:  { bg: 'rgba(239,68,68,0.08)',   border: 'rgba(239,68,68,0.25)',   dot: '#ef4444' },
            }[level];
            return (
              <div key={msg} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px', borderRadius: 12, background: styles.bg, border: `1px solid ${styles.border}` }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: styles.dot, flexShrink: 0, boxShadow: `0 0 6px ${styles.dot}` }} />
                <p style={{ flex: 1, fontSize: 13, color: 'var(--text-primary)' }}>{msg}</p>
                <span style={{ fontSize: 11, fontFamily: 'JetBrains Mono, monospace', background: 'rgba(255,255,255,0.04)', padding: '2px 8px', borderRadius: 6, color: 'var(--text-muted)' }}>{svc}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                  <Clock size={10} /> {time}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
