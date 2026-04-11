import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import {
  Activity, Eye, EyeOff, Mail, Lock, User, Briefcase,
  ArrowRight, Check, X
} from 'lucide-react';
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer } from 'recharts';

const radarData = [
  { subject: 'Uptime',   A: 99 },
  { subject: 'Latency',  A: 85 },
  { subject: 'Errors',   A: 92 },
  { subject: 'Security', A: 97 },
  { subject: 'Scale',    A: 88 },
  { subject: 'Coverage', A: 94 },
];

const ROLES = ['Platform Engineer', 'DevOps Engineer', 'SRE', 'Developer', 'Engineering Manager', 'Observer'];

function pwStrength(pw) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return score;
}

const STRENGTH_LABELS = ['', 'Weak', 'Fair', 'Good', 'Strong'];
const STRENGTH_COLORS = ['', '#ef4444', '#f59e0b', '#10b981', '#6366f1'];

export default function Signup() {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'Platform Engineer' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const strength = pwStrength(form.password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name || !form.email || !form.password) { setError('Please fill in all fields.'); return; }
    if (form.password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    setLoading(true);
    await new Promise(r => setTimeout(r, 1200));
    const user = { name: form.name, email: form.email, role: form.role, joinedAt: new Date().toISOString() };
    localStorage.setItem('pulseops_user', JSON.stringify(user));
    router.push('/');
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: 'var(--bg-primary)', fontFamily: 'Inter, sans-serif' }}>
      {/* ── Right panel — form ── */}
      <div style={{
        width: '100%', maxWidth: 500,
        display: 'flex', flexDirection: 'column', justifyContent: 'center',
        padding: '48px 40px',
        background: 'rgba(13,17,23,0.95)',
        borderRight: '1px solid var(--border-default)',
        position: 'relative',
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 40 }}>
          <div style={{ width: 38, height: 38, borderRadius: 11, background: 'var(--gradient-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 20px rgba(99,102,241,0.4)' }}>
            <Activity size={20} color="white" />
          </div>
          <span style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 800, fontSize: 20, background: 'var(--gradient-primary)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>PulseOps</span>
        </div>

        <div style={{ opacity: mounted ? 1 : 0, transition: 'opacity 0.5s ease' }}>
          <h2 style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 800, fontSize: 30, color: 'var(--text-primary)' }}>
            Create your account
          </h2>
          <p style={{ color: 'var(--text-muted)', marginTop: 6, fontSize: 14 }}>
            Start monitoring your distributed services in minutes
          </p>

          <form onSubmit={handleSubmit} style={{ marginTop: 36 }}>
            {/* Name */}
            <div style={{ marginBottom: 18 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 8 }}>Full Name</label>
              <div style={{ position: 'relative' }}>
                <User size={15} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  className="input-field"
                  type="text"
                  placeholder="Sameer Dhande"
                  style={{ paddingLeft: 42 }}
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                />
              </div>
            </div>

            {/* Email */}
            <div style={{ marginBottom: 18 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 8 }}>Work Email</label>
              <div style={{ position: 'relative' }}>
                <Mail size={15} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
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

            {/* Role */}
            <div style={{ marginBottom: 18 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 8 }}>Role</label>
              <div style={{ position: 'relative' }}>
                <Briefcase size={15} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', zIndex: 2 }} />
                <select
                  className="input-field"
                  style={{ paddingLeft: 42, appearance: 'none', cursor: 'pointer' }}
                  value={form.role}
                  onChange={e => setForm({ ...form, role: e.target.value })}
                >
                  {ROLES.map(r => <option key={r} value={r} style={{ background: '#0d1117' }}>{r}</option>)}
                </select>
              </div>
            </div>

            {/* Password */}
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 8 }}>Password</label>
              <div style={{ position: 'relative' }}>
                <Lock size={15} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  className="input-field"
                  type={showPw ? 'text' : 'password'}
                  placeholder="Min. 8 characters"
                  style={{ paddingLeft: 42, paddingRight: 42 }}
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                />
                <button type="button" onClick={() => setShowPw(!showPw)}
                  style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>

              {/* Strength bar */}
              {form.password && (
                <div style={{ marginTop: 10 }}>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {[1, 2, 3, 4].map(i => (
                      <div key={i} style={{
                        flex: 1, height: 3, borderRadius: 2,
                        background: i <= strength ? STRENGTH_COLORS[strength] : 'rgba(255,255,255,0.08)',
                        transition: 'background 0.3s ease',
                      }} />
                    ))}
                  </div>
                  <p style={{ fontSize: 11, marginTop: 4, color: STRENGTH_COLORS[strength] }}>{STRENGTH_LABELS[strength]}</p>
                </div>
              )}
            </div>

            {/* Password checklist */}
            {form.password && (
              <div style={{ marginBottom: 20, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {[
                  { label: '8+ characters',    ok: form.password.length >= 8 },
                  { label: 'Uppercase letter',  ok: /[A-Z]/.test(form.password) },
                  { label: 'Number',            ok: /[0-9]/.test(form.password) },
                  { label: 'Special character', ok: /[^A-Za-z0-9]/.test(form.password) },
                ].map(({ label, ok }) => (
                  <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <div style={{ width: 16, height: 16, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: ok ? 'rgba(16,185,129,0.2)' : 'rgba(255,255,255,0.05)' }}>
                      {ok ? <Check size={9} style={{ color: '#10b981' }} /> : <X size={9} style={{ color: 'var(--text-muted)' }} />}
                    </div>
                    <span style={{ fontSize: 11, color: ok ? '#10b981' : 'var(--text-muted)' }}>{label}</span>
                  </div>
                ))}
              </div>
            )}

            {error && (
              <div style={{ marginBottom: 16, padding: '12px 16px', borderRadius: 10, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', fontSize: 13 }}>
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
                <><div style={{ width: 15, height: 15, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} /> Setting up workspace…</>
              ) : (
                <>Create Account <ArrowRight size={15} /></>
              )}
            </button>

            <p style={{ textAlign: 'center', marginTop: 24, fontSize: 12, color: 'var(--text-muted)' }}>
              By creating an account you agree to our{' '}
              <a href="#" style={{ color: '#6366f1' }}>Terms</a> &{' '}
              <a href="#" style={{ color: '#6366f1' }}>Privacy Policy</a>
            </p>

            <p style={{ textAlign: 'center', marginTop: 16, fontSize: 13, color: 'var(--text-muted)' }}>
              Already have an account?{' '}
              <Link href="/login" style={{ color: '#6366f1', fontWeight: 600 }}>Sign in →</Link>
            </p>
          </form>
        </div>

        <p style={{ position: 'absolute', bottom: 24, left: 0, right: 0, textAlign: 'center', fontSize: 11, color: 'var(--text-muted)' }}>
          © 2025 PulseOps · Built by Sameer Dhande
        </p>
      </div>

      {/* ── Left visual panel ── */}
      <div
        className="hidden lg:flex"
        style={{
          flex: 1, flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          background: 'linear-gradient(145deg, #060b1a 0%, #0d1117 100%)',
          padding: 64, position: 'relative', overflow: 'hidden',
        }}
      >
        <div style={{ position: 'absolute', width: 700, height: 700, borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.09) 0%, transparent 60%)', top: -200, right: -200 }} />

        <div style={{ textAlign: 'center', maxWidth: 440, position: 'relative', zIndex: 2 }}>
          <h2 style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 800, fontSize: 36, color: 'var(--text-primary)', lineHeight: 1.2 }}>
            Your Platform's<br />
            <span style={{ background: 'var(--gradient-primary)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>Health Score</span>
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: 12, fontSize: 15, lineHeight: 1.7 }}>
            Built-in observability scoring across all dimensions of your infrastructure.
          </p>
        </div>

        {/* Radar Chart */}
        <div className="glass animate-float" style={{ marginTop: 40, borderRadius: 24, padding: '24px 32px', position: 'relative', zIndex: 2 }}>
          <p style={{ textAlign: 'center', fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: 4 }}>Platform Score</p>
          <p style={{ textAlign: 'center', fontFamily: 'Outfit, sans-serif', fontSize: 40, fontWeight: 800, background: 'var(--gradient-primary)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>92/100</p>
          <ResponsiveContainer width={300} height={240}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="rgba(99,102,241,0.15)" />
              <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
              <Radar name="Score" dataKey="A" stroke="#6366f1" fill="#6366f1" fillOpacity={0.2} strokeWidth={2} />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        {/* Stats row */}
        <div style={{ display: 'flex', gap: 16, marginTop: 36, position: 'relative', zIndex: 2 }}>
          {[
            { label: 'Services Monitored', value: '12' },
            { label: 'Alerts Today',        value: '3' },
            { label: 'Avg Response Time',   value: '145ms' },
          ].map(({ label, value }) => (
            <div key={label} className="glass" style={{ padding: '14px 20px', borderRadius: 16, textAlign: 'center', minWidth: 100 }}>
              <p style={{ fontFamily: 'Outfit, sans-serif', fontSize: 22, fontWeight: 700, background: 'var(--gradient-primary)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>{value}</p>
              <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>{label}</p>
            </div>
          ))}
        </div>
      </div>

      <style jsx global>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
