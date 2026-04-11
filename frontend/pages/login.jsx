import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import {
  Activity, Eye, EyeOff, Mail, Lock, ArrowRight, Shield, Zap, BarChart3, Server
} from 'lucide-react';
import {
  AreaChart, Area, ResponsiveContainer, Tooltip
} from 'recharts';

const sparkData = [
  { v: 30 }, { v: 55 }, { v: 40 }, { v: 80 }, { v: 65 }, { v: 90 },
  { v: 72 }, { v: 85 }, { v: 60 }, { v: 95 }, { v: 78 }, { v: 100 },
];

const FEATURES = [
  { icon: Shield,   label: 'Enterprise Security',    desc: 'SOC2 compliant, end-to-end encrypted' },
  { icon: Zap,      label: 'Real-Time Anomaly AI',  desc: 'ML-powered detection in < 200ms' },
  { icon: BarChart3,label: 'Deep Analytics',         desc: '360° observability across all services' },
  { icon: Server,   label: '9-Phase Architecture',   desc: 'Polyglot microservices at scale' },
];

export default function Login() {
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.email || !form.password) { setError('Please fill in all fields.'); return; }
    setLoading(true);
    await new Promise(r => setTimeout(r, 1200));
    // Mock auth
    const user = {
      name: form.email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
      email: form.email,
      role: 'Platform Engineer',
      joinedAt: new Date().toISOString(),
    };
    localStorage.setItem('pulseops_user', JSON.stringify(user));
    router.push('/');
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: 'var(--bg-primary)', fontFamily: 'Inter, sans-serif' }}>
      {/* ── Left Panel ── */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          padding: '48px',
          position: 'relative',
          overflow: 'hidden',
          background: 'linear-gradient(145deg, #060b1a 0%, #0d1117 50%, #060b1a 100%)',
        }}
        className="hidden lg:flex"
      >
        {/* Background glow orbs */}
        <div style={{
          position: 'absolute', width: 600, height: 600, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 65%)',
          top: -200, left: -200, pointerEvents: 'none',
        }} />
        <div style={{
          position: 'absolute', width: 400, height: 400, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(6,182,212,0.08) 0%, transparent 65%)',
          bottom: -100, right: -100, pointerEvents: 'none',
        }} />

        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, position: 'relative', zIndex: 2 }}>
          <div style={{
            width: 44, height: 44, borderRadius: 12,
            background: 'var(--gradient-primary)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 24px rgba(99,102,241,0.5)',
          }}>
            <Activity size={22} color="white" />
          </div>
          <div>
            <h1 style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 800, fontSize: 22, background: 'var(--gradient-primary)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              PulseOps
            </h1>
            <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>Observability Platform</p>
          </div>
        </div>

        {/* Hero text */}
        <div style={{ position: 'relative', zIndex: 2, marginTop: 80 }}>
          <h2 style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 800, fontSize: 42, lineHeight: 1.15, color: 'var(--text-primary)' }}>
            Monitor. Detect.<br />
            <span style={{ background: 'var(--gradient-primary)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              Optimize.
            </span>
          </h2>
          <p style={{ marginTop: 16, fontSize: 15, color: 'var(--text-secondary)', lineHeight: 1.7, maxWidth: 430 }}>
            AI-powered API observability and anomaly detection for distributed microservices. Get full visibility in real time.
          </p>
        </div>

        {/* Live chart widget */}
        <div
          className="glass"
          style={{ borderRadius: 20, padding: '20px 24px', marginTop: 48, position: 'relative', zIndex: 2, maxWidth: 480 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <div>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>System Throughput</p>
              <p style={{ fontSize: 28, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'Outfit, sans-serif', marginTop: 2 }}>4.2K <span style={{ fontSize: 14, fontWeight: 400, color: 'var(--text-muted)' }}>req/s</span></p>
            </div>
            <span className="badge badge-success">● Live</span>
          </div>
          <ResponsiveContainer width="100%" height={90}>
            <AreaChart data={sparkData} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="lgAuth" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area type="monotone" dataKey="v" stroke="#6366f1" strokeWidth={2.5} fill="url(#lgAuth)" dot={false} />
              <Tooltip
                contentStyle={{ background: '#0d1117', border: '1px solid rgba(99,102,241,0.3)', borderRadius: 10, fontSize: 12 }}
                labelStyle={{ display: 'none' }}
                formatter={(v) => [`${v * 42} req/s`, '']}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Feature list */}
        <div style={{ marginTop: 40, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, position: 'relative', zIndex: 2 }}>
          {FEATURES.map(({ icon: Icon, label, desc }) => (
            <div key={label} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <div style={{
                width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Icon size={15} style={{ color: '#6366f1' }} />
              </div>
              <div>
                <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>{label}</p>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Floating stat cards */}
        <div style={{ position: 'absolute', bottom: 48, right: 48, display: 'flex', gap: 12, zIndex: 2 }}>
          {[{ v: '99.9%', l: 'Uptime' }, { v: '<200ms', l: 'Detection' }, { v: '9', l: 'Phases' }].map(({ v, l }) => (
            <div key={l} className="glass" style={{ padding: '10px 16px', borderRadius: 14, textAlign: 'center' }}>
              <p style={{ fontSize: 16, fontWeight: 700, fontFamily: 'Outfit, sans-serif', background: 'var(--gradient-primary)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>{v}</p>
              <p style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>{l}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Right Panel — Login Form ── */}
      <div style={{
        width: '100%', maxWidth: 480,
        display: 'flex', flexDirection: 'column', justifyContent: 'center',
        padding: '48px 40px',
        background: 'rgba(13,17,23,0.95)',
        borderLeft: '1px solid var(--border-default)',
        position: 'relative',
      }}>
        {/* Mobile logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 40 }} className="flex lg:hidden">
          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--gradient-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Activity size={18} color="white" />
          </div>
          <span style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 800, fontSize: 18, background: 'var(--gradient-primary)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>PulseOps</span>
        </div>

        <div style={{ opacity: mounted ? 1 : 0, transform: mounted ? 'translateY(0)' : 'translateY(16px)', transition: 'all 0.5s ease' }}>
          <h2 style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 800, fontSize: 32, color: 'var(--text-primary)' }}>
            Welcome back
          </h2>
          <p style={{ color: 'var(--text-muted)', marginTop: 6, fontSize: 14 }}>
            Sign in to access your observability dashboard
          </p>

          <form onSubmit={handleSubmit} style={{ marginTop: 40 }}>
            {/* Email */}
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 8 }}>
                Email address
              </label>
              <div style={{ position: 'relative' }}>
                <Mail size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  className="input-field"
                  type="email"
                  placeholder="you@company.com"
                  style={{ paddingLeft: 42 }}
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                />
              </div>
            </div>

            {/* Password */}
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 8 }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <Lock size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  className="input-field"
                  type={showPw ? 'text' : 'password'}
                  placeholder="••••••••"
                  style={{ paddingLeft: 42, paddingRight: 42 }}
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 28 }}>
              <a href="#" style={{ fontSize: 13, color: '#6366f1', fontWeight: 500 }}>Forgot password?</a>
            </div>

            {error && (
              <div style={{ marginBottom: 20, padding: '12px 16px', borderRadius: 10, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', fontSize: 13 }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              className="btn-primary"
              style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
              disabled={loading}
            >
              {loading ? (
                <>
                  <div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                  Signing in…
                </>
              ) : (
                <>Sign In <ArrowRight size={16} /></>
              )}
            </button>

            {/* Demo credentials */}
            <div
              style={{ marginTop: 24, padding: '14px 16px', borderRadius: 12, background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.15)', cursor: 'pointer' }}
              onClick={() => setForm({ email: 'sameer@pulseops.io', password: 'pulseops123' })}
            >
              <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>🚀 Quick Demo</p>
              <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>sameer@pulseops.io / pulseops123</p>
            </div>

            <p style={{ textAlign: 'center', marginTop: 28, fontSize: 13, color: 'var(--text-muted)' }}>
              Don't have an account?{' '}
              <Link href="/signup" style={{ color: '#6366f1', fontWeight: 600 }}>Create one →</Link>
            </p>
          </form>
        </div>

        {/* Bottom */}
        <p style={{ position: 'absolute', bottom: 24, left: 0, right: 0, textAlign: 'center', fontSize: 11, color: 'var(--text-muted)' }}>
          © 2025 PulseOps · Built by Sameer Dhande
        </p>
      </div>

      <style jsx global>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
