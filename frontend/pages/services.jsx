import { useState } from 'react';
import { Server, Activity, Database, Shield, Zap, MessageSquare, BarChart3, Lock, Cpu, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { LineChart, Line, ResponsiveContainer, Tooltip } from 'recharts';

function sparkline(base, variance = 30) {
  return Array.from({ length: 12 }, () => ({ v: base + Math.random() * variance - variance / 2 }));
}

const SERVICES = [
  {
    id: 'ml-svc',
    name: 'ML Anomaly Service',
    icon: Activity,
    color: '#6366f1',
    status: 'healthy',
    version: 'v2.4.1',
    phase: 'Phase 6',
    language: 'Python',
    port: 5000,
    uptime: '99.97%',
    latency: 145,
    rps: 14200,
    cpu: 42,
    mem: 68,
    desc: 'XGBoost-based anomaly detection for API traffic. Streams from Kafka, runs real-time inference, and publishes scores to the Alert Manager.',
    endpoints: ['/predict', '/health', '/docs', '/metrics'],
    spark: sparkline(145, 40),
  },
  {
    id: 'alert-svc',
    name: 'Alert Manager',
    icon: AlertTriangle,
    color: '#f59e0b',
    status: 'healthy',
    version: 'v1.8.0',
    phase: 'Phase 5',
    language: 'Node.js',
    port: 3000,
    uptime: '99.94%',
    latency: 62,
    rps: 9800,
    cpu: 28,
    mem: 45,
    desc: 'Processes anomaly scores, evaluates alert rules, sends notifications via email/Slack, and maintains alert history in PostgreSQL.',
    endpoints: ['/api/alerts', '/api/health', '/api/rules', '/api/webhook'],
    spark: sparkline(62, 20),
  },
  {
    id: 'postgres',
    name: 'PostgreSQL',
    icon: Database,
    color: '#06b6d4',
    status: 'healthy',
    version: '15.4',
    phase: 'Phase 2',
    language: 'C',
    port: 5432,
    uptime: '99.99%',
    latency: 8,
    rps: 31000,
    cpu: 33,
    mem: 72,
    desc: 'Primary relational store for alert history, service metadata, user accounts, and ML model versioning records.',
    endpoints: ['/postgres', ':5432'],
    spark: sparkline(8, 5),
  },
  {
    id: 'redis',
    name: 'Redis Cache',
    icon: Zap,
    color: '#10b981',
    status: 'healthy',
    version: '7.2',
    phase: 'Phase 3',
    language: 'C',
    port: 6379,
    uptime: '100%',
    latency: 1,
    rps: 52000,
    cpu: 12,
    mem: 34,
    desc: 'High-speed caching layer for session tokens, rate limiting counters, and frequently queried service statuses.',
    endpoints: [':6379'],
    spark: sparkline(1, 1),
  },
  {
    id: 'kafka',
    name: 'Kafka Message Bus',
    icon: MessageSquare,
    color: '#f97316',
    status: 'degraded',
    version: '3.6.0',
    phase: 'Phase 4',
    language: 'Scala/Java',
    port: 9092,
    uptime: '98.7%',
    latency: 220,
    rps: 18000,
    cpu: 68,
    mem: 81,
    desc: 'Central event streaming backbone. Routes API telemetry from instrumented services to the ML pipeline for real-time anomaly analysis.',
    endpoints: [':9092', ':2181 (ZK)'],
    spark: sparkline(220, 80),
  },
  {
    id: 'api-gw',
    name: 'API Gateway',
    icon: Shield,
    color: '#8b5cf6',
    status: 'healthy',
    version: 'v3.1',
    phase: 'Phase 1',
    language: 'Go',
    port: 8080,
    uptime: '99.98%',
    latency: 38,
    rps: 52000,
    cpu: 24,
    mem: 29,
    desc: 'Kong-based API Gateway with rate limiting, JWT auth, request tracing via OpenTelemetry, and traffic splitting for canary deployments.',
    endpoints: [':8080', '/admin:8001'],
    spark: sparkline(38, 12),
  },
  {
    id: 'auth-svc',
    name: 'Auth Service',
    icon: Lock,
    color: '#ec4899',
    status: 'healthy',
    version: 'v1.2.3',
    phase: 'Phase 7',
    language: 'Go',
    port: 4000,
    uptime: '99.99%',
    latency: 95,
    rps: 18000,
    cpu: 16,
    mem: 22,
    desc: 'Handles JWT issuance, OAuth 2.0 flows, RBAC enforcement, and service-to-service mTLS token exchange.',
    endpoints: ['/auth/token', '/auth/refresh', '/auth/introspect'],
    spark: sparkline(95, 25),
  },
  {
    id: 'prometheus',
    name: 'Prometheus',
    icon: BarChart3,
    color: '#fb923c',
    status: 'healthy',
    version: 'v2.48',
    phase: 'Phase 8',
    language: 'Go',
    port: 9090,
    uptime: '99.9%',
    latency: 8,
    rps: 4200,
    cpu: 7,
    mem: 55,
    desc: 'Scrapes /metrics endpoints across all services at 15s intervals. Stores TSDB data with 30-day retention for dashboarding and alerting rules.',
    endpoints: [':9090', '/metrics'],
    spark: sparkline(8, 3),
  },
  {
    id: 'otel',
    name: 'OTel Collector',
    icon: Cpu,
    color: '#14b8a6',
    status: 'healthy',
    version: 'v0.91',
    phase: 'Phase 9',
    language: 'Go',
    port: 4317,
    uptime: '99.95%',
    latency: 14,
    rps: 8800,
    cpu: 9,
    mem: 31,
    desc: 'OpenTelemetry Collector receives traces, metrics and logs from all services. Exports to Jaeger, Prometheus and Elasticsearch.',
    endpoints: [':4317 (gRPC)', ':4318 (HTTP)', ':8888 /metrics'],
    spark: sparkline(14, 5),
  },
];

function StatusBadge({ status }) {
  const map = {
    healthy:  { cls: 'badge-success', label: 'Healthy' },
    degraded: { cls: 'badge-warning', label: 'Degraded' },
    offline:  { cls: 'badge-danger',  label: 'Offline' },
  };
  const { cls, label } = map[status] || map.offline;
  return <span className={`badge ${cls}`}>{label}</span>;
}

function MiniSparkline({ data, color }) {
  return (
    <ResponsiveContainer width={80} height={32}>
      <LineChart data={data} margin={{ top: 2, right: 2, bottom: 2, left: 2 }}>
        <Line type="monotone" dataKey="v" stroke={color} strokeWidth={1.5} dot={false} />
        <Tooltip contentStyle={{ display: 'none' }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

function Bar({ pct, color }) {
  return (
    <div style={{ height: 4, background: 'rgba(255,255,255,0.07)', borderRadius: 2, overflow: 'hidden', marginTop: 4 }}>
      <div style={{ height: '100%', width: `${pct}%`, background: pct > 80 ? '#ef4444' : pct > 60 ? '#f59e0b' : color, borderRadius: 2, transition: 'width 0.6s ease' }} />
    </div>
  );
}

export default function Services() {
  const [selected, setSelected] = useState(null);
  const [filter, setFilter] = useState('all');

  const filtered = filter === 'all' ? SERVICES : SERVICES.filter(s => s.status === filter);

  const healthyCount  = SERVICES.filter(s => s.status === 'healthy').length;
  const degradedCount = SERVICES.filter(s => s.status === 'degraded').length;

  return (
    <div>
      {/* Summary pills */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 28, flexWrap: 'wrap' }}>
        {[
          { key: 'all',     label: `All (${SERVICES.length})`, color: '#6366f1' },
          { key: 'healthy', label: `Healthy (${healthyCount})`, color: '#10b981' },
          { key: 'degraded',label: `Degraded (${degradedCount})`, color: '#f59e0b' },
        ].map(({ key, label, color }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            style={{
              padding: '8px 18px', borderRadius: 12, fontSize: 12, fontWeight: 600, cursor: 'pointer',
              background: filter === key ? `${color}20` : 'rgba(15,23,42,0.5)',
              border: filter === key ? `1px solid ${color}50` : '1px solid var(--border-default)',
              color: filter === key ? color : 'var(--text-muted)',
              transition: 'all 0.2s ease', fontFamily: 'Inter, sans-serif',
            }}
          >
            {label}
          </button>
        ))}
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#10b981' }}>
            <CheckCircle2 size={13} /> {healthyCount} healthy
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#f59e0b' }}>
            <AlertTriangle size={13} /> {degradedCount} degraded
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: selected ? '1fr 380px' : '1fr', gap: 20, transition: 'all 0.3s ease' }}>
        {/* Cards grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
          {filtered.map((svc) => {
            const Icon = svc.icon;
            const isSelected = selected?.id === svc.id;
            return (
              <div
                key={svc.id}
                onClick={() => setSelected(isSelected ? null : svc)}
                className="card"
                style={{
                  padding: 20, cursor: 'pointer',
                  borderColor: isSelected ? 'rgba(99,102,241,0.5)' : 'var(--border-default)',
                  boxShadow: isSelected ? '0 0 20px rgba(99,102,241,0.2)' : 'none',
                  transition: 'all 0.25s ease',
                }}
              >
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                      width: 38, height: 38, borderRadius: 11,
                      background: `${svc.color}18`, border: `1px solid ${svc.color}35`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    }}>
                      <Icon size={17} style={{ color: svc.color }} />
                    </div>
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>{svc.name}</p>
                      <p style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>{svc.version} · {svc.phase}</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                    <StatusBadge status={svc.status} />
                    <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace' }}>:{svc.port}</span>
                  </div>
                </div>

                {/* Metrics row */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 14 }}>
                  {[
                    { label: 'Latency', value: `${svc.latency}ms` },
                    { label: 'RPS',     value: `${(svc.rps / 1000).toFixed(1)}K` },
                    { label: 'Uptime',  value: svc.uptime },
                  ].map(({ label, value }) => (
                    <div key={label} style={{ background: 'rgba(15,23,42,0.5)', borderRadius: 8, padding: '8px 10px' }}>
                      <p style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</p>
                      <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'JetBrains Mono, monospace', marginTop: 2 }}>{value}</p>
                    </div>
                  ))}
                </div>

                {/* CPU / Mem bars */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>CPU</span>
                      <span style={{ fontSize: 10, fontFamily: 'JetBrains Mono, monospace', color: svc.cpu > 80 ? '#ef4444' : 'var(--text-secondary)' }}>{svc.cpu}%</span>
                    </div>
                    <Bar pct={svc.cpu} color={svc.color} />
                  </div>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Memory</span>
                      <span style={{ fontSize: 10, fontFamily: 'JetBrains Mono, monospace', color: svc.mem > 80 ? '#ef4444' : 'var(--text-secondary)' }}>{svc.mem}%</span>
                    </div>
                    <Bar pct={svc.mem} color={svc.color} />
                  </div>
                </div>

                {/* Sparkline */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
                  <MiniSparkline data={svc.spark} color={svc.color} />
                </div>
              </div>
            );
          })}
        </div>

        {/* Detail panel */}
        {selected && (
          <div className="card" style={{ padding: 24, position: 'sticky', top: 88, alignSelf: 'flex-start', height: 'fit-content' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20, paddingBottom: 16, borderBottom: '1px solid var(--border-default)' }}>
              <div style={{
                width: 44, height: 44, borderRadius: 12,
                background: `${selected.color}18`, border: `1px solid ${selected.color}35`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <selected.icon size={20} style={{ color: selected.color }} />
              </div>
              <div>
                <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>{selected.name}</h3>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 4 }}>
                  <StatusBadge status={selected.status} />
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{selected.version}</span>
                </div>
              </div>
            </div>

            <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: 20 }}>{selected.desc}</p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 20 }}>
              {[
                { label: 'Language', value: selected.language },
                { label: 'Phase',    value: selected.phase },
                { label: 'Port',     value: `:${selected.port}` },
                { label: 'Uptime',   value: selected.uptime },
                { label: 'CPU',      value: `${selected.cpu}%` },
                { label: 'Memory',   value: `${selected.mem}%` },
              ].map(({ label, value }) => (
                <div key={label} style={{ background: 'rgba(15,23,42,0.5)', borderRadius: 8, padding: '10px 12px' }}>
                  <p style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</p>
                  <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'JetBrains Mono, monospace', marginTop: 2 }}>{value}</p>
                </div>
              ))}
            </div>

            <div>
              <p style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', marginBottom: 10 }}>Endpoints</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {selected.endpoints.map(ep => (
                  <code key={ep} style={{ display: 'block', fontSize: 11, padding: '6px 10px', borderRadius: 8, background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(99,102,241,0.12)', color: selected.color, fontFamily: 'JetBrains Mono, monospace' }}>
                    {ep}
                  </code>
                ))}
              </div>
            </div>

            <button
              onClick={() => setSelected(null)}
              className="btn-ghost"
              style={{ width: '100%', marginTop: 20, fontSize: 12 }}
            >
              Close Panel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
