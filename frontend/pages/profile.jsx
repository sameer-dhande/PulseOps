import { useState, useEffect } from 'react';
import {
  User, Mail, Briefcase, Calendar, Shield, Bell, Key,
  Check, Edit3, Activity, Server, AlertTriangle, BarChart3,
  Clock, MapPin, Github, Linkedin, Globe
} from 'lucide-react';
import {
  AreaChart, Area, ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts';

const activityData = [
  { day: 'Mon', events: 12 }, { day: 'Tue', events: 28 }, { day: 'Wed', events: 18 },
  { day: 'Thu', events: 35 }, { day: 'Fri', events: 22 }, { day: 'Sat', events: 8 }, { day: 'Sun', events: 14 },
];

const ACTIVITY_LOG = [
  { icon: Activity,       color: '#6366f1', msg: 'Deployed ML anomaly model v2.4',       time: '2 hours ago' },
  { icon: AlertTriangle,  color: '#f59e0b', msg: 'Acknowledged CPU spike alert',          time: '4 hours ago' },
  { icon: Server,         color: '#10b981', msg: 'Scaled payment-service to 3 replicas', time: '1 day ago' },
  { icon: BarChart3,      color: '#06b6d4', msg: 'Exported analytics report (7 days)',    time: '2 days ago' },
  { icon: Shield,         color: '#8b5cf6', msg: 'Updated API rate limiting rules',       time: '3 days ago' },
];

const STATS = [
  { label: 'Services Managed',  value: '12',    color: '#6366f1' },
  { label: 'Alerts Resolved',   value: '284',   color: '#10b981' },
  { label: 'Deployments',       value: '47',    color: '#06b6d4' },
  { label: 'Uptime This Month', value: '99.9%', color: '#f59e0b' },
];

export default function Profile() {
  const [user, setUser] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [saved, setSaved] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const u = JSON.parse(localStorage.getItem('pulseops_user') || '{}');
        const merged = {
          name:     u.name     || 'Sameer Dhande',
          email:    u.email    || 'sameer@pulseops.io',
          role:     u.role     || 'Platform Engineer',
          joinedAt: u.joinedAt || '2024-01-15T00:00:00Z',
          location: u.location || 'Pune, India',
          github:   u.github   || 'sameer-khan',
          bio:      u.bio      || 'Building resilient distributed systems. Passionate about observability, ML ops, and cloud infrastructure.',
        };
        setUser(merged);
        setForm(merged);
      } catch {
        const def = { name: 'Sameer Dhande', email: 'sameer@pulseops.io', role: 'Platform Engineer', bio: '', location: '', github: '' };
        setUser(def);
        setForm(def);
      }
    }
  }, []);

  const handleSave = () => {
    const updated = { ...user, ...form };
    setUser(updated);
    if (typeof window !== 'undefined') localStorage.setItem('pulseops_user', JSON.stringify(updated));
    setEditing(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const joinedDate = user?.joinedAt ? new Date(user.joinedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '—';
  const initials = user?.name ? user.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) : 'U';

  const TABS = ['overview', 'activity', 'security'];

  return (
    <div style={{ maxWidth: 1000 }}>
      {/* Cover + Avatar */}
      <div style={{ borderRadius: 24, overflow: 'hidden', border: '1px solid var(--border-default)' }}>
        {/* Cover */}
        <div style={{
          height: 160,
          background: 'linear-gradient(135deg, #312e81 0%, #4f46e5 30%, #7c3aed 60%, #0891b2 100%)',
          position: 'relative',
        }}>
          {/* Decorative circles */}
          {[...Array(5)].map((_, i) => (
            <div key={i} style={{
              position: 'absolute',
              width: 80 + i * 40, height: 80 + i * 40,
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.08)',
              top: -20 + i * 10, right: -20 + i * 15,
            }} />
          ))}
          <div style={{ position: 'absolute', top: 16, right: 16 }}>
            <span className="badge badge-success">● Online</span>
          </div>
        </div>

        {/* Avatar + info row */}
        <div style={{
          background: 'rgba(13,17,23,0.95)',
          borderTop: '1px solid var(--border-default)',
          padding: '0 32px 28px',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 20 }}>
            <div style={{
              width: 88, height: 88, borderRadius: 22,
              background: 'var(--gradient-primary)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'Outfit, sans-serif', fontWeight: 800, fontSize: 32, color: 'white',
              border: '4px solid #050816',
              marginTop: -44, flexShrink: 0,
              boxShadow: '0 0 30px rgba(99,102,241,0.4)',
            }}>
              {initials}
            </div>
            <div style={{ paddingBottom: 4 }}>
              <h1 style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 800, fontSize: 22, color: 'var(--text-primary)' }}>
                {user?.name}
              </h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4, flexWrap: 'wrap' }}>
                <span className="badge badge-purple">{user?.role}</span>
                {user?.location && (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--text-muted)' }}>
                    <MapPin size={11} /> {user.location}
                  </span>
                )}
                <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--text-muted)' }}>
                  <Calendar size={11} /> Joined {joinedDate}
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, paddingBottom: 4 }}>
            <button
              onClick={() => setEditing(!editing)}
              className="btn-ghost"
              style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, padding: '8px 18px' }}
            >
              <Edit3 size={13} /> {editing ? 'Cancel' : 'Edit Profile'}
            </button>
            {editing && (
              <button
                onClick={handleSave}
                className="btn-primary"
                style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, padding: '8px 18px' }}
              >
                <Check size={13} /> Save Changes
              </button>
            )}
          </div>
        </div>
      </div>

      {saved && (
        <div style={{ marginTop: 16, padding: '12px 18px', borderRadius: 12, background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', color: '#10b981', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Check size={15} /> Profile updated successfully!
        </div>
      )}

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginTop: 24 }}>
        {STATS.map(({ label, value, color }) => (
          <div key={label} className="card" style={{ padding: '20px 24px', textAlign: 'center' }}>
            <p style={{ fontFamily: 'Outfit, sans-serif', fontSize: 28, fontWeight: 800, color }}>{value}</p>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{label}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginTop: 28, background: 'rgba(15,23,42,0.5)', borderRadius: 14, padding: 4, width: 'fit-content' }}>
        {TABS.map(t => (
          <button
            key={t}
            onClick={() => setActiveTab(t)}
            style={{
              padding: '8px 20px', borderRadius: 10, fontSize: 13, fontWeight: 500,
              background: activeTab === t ? 'rgba(99,102,241,0.2)' : 'transparent',
              border: activeTab === t ? '1px solid rgba(99,102,241,0.35)' : '1px solid transparent',
              color: activeTab === t ? 'var(--text-primary)' : 'var(--text-muted)',
              cursor: 'pointer', transition: 'all 0.2s ease', textTransform: 'capitalize',
              fontFamily: 'Inter, sans-serif',
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Tab: Overview */}
      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginTop: 24 }}>
          {/* Bio / Edit */}
          <div className="card" style={{ padding: 24 }}>
            <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 16 }}>About</h3>
            {editing ? (
              <textarea
                className="input-field"
                rows={4}
                value={form.bio}
                onChange={e => setForm({ ...form, bio: e.target.value })}
                placeholder="Tell us about yourself..."
                style={{ resize: 'vertical', fontFamily: 'Inter, sans-serif', fontSize: 13 }}
              />
            ) : (
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                {user?.bio || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No bio added yet.</span>}
              </p>
            )}

            <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                { icon: Mail,      label: 'Email',    key: 'email', val: user?.email },
                { icon: Briefcase, label: 'Role',     key: 'role',  val: user?.role },
                { icon: MapPin,    label: 'Location', key: 'location', val: user?.location || '—' },
              ].map(({ icon: Icon, label, key, val }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(99,102,241,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon size={14} style={{ color: '#6366f1' }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>{label}</p>
                    {editing ? (
                      <input className="input-field" style={{ padding: '6px 10px', fontSize: 12, marginTop: 2 }} value={form[key] || ''} onChange={e => setForm({ ...form, [key]: e.target.value })} />
                    ) : (
                      <p style={{ fontSize: 13, color: 'var(--text-primary)', marginTop: 1 }}>{val}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Activity Chart */}
          <div className="card" style={{ padding: 24 }}>
            <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>Weekly Activity</h3>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 20 }}>Platform interactions this week</p>
            <ResponsiveContainer width="100%" height={160}>
              <AreaChart data={activityData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="lgProfile" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#0d1117', border: '1px solid rgba(99,102,241,0.3)', borderRadius: 10, fontSize: 12 }} />
                <Area type="monotone" dataKey="events" stroke="#6366f1" strokeWidth={2.5} fill="url(#lgProfile)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Tab: Activity */}
      {activeTab === 'activity' && (
        <div className="card" style={{ padding: 24, marginTop: 24 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 20 }}>Recent Activity</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {ACTIVITY_LOG.map(({ icon: Icon, color, msg, time }, i) => (
              <div key={i} style={{ display: 'flex', gap: 16, position: 'relative', paddingBottom: i < ACTIVITY_LOG.length - 1 ? 24 : 0 }}>
                {/* Line */}
                {i < ACTIVITY_LOG.length - 1 && (
                  <div style={{ position: 'absolute', left: 15, top: 32, bottom: 0, width: 1, background: 'rgba(99,102,241,0.15)' }} />
                )}
                <div style={{ width: 32, height: 32, borderRadius: 10, background: `${color}18`, border: `1px solid ${color}35`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Icon size={14} style={{ color }} />
                </div>
                <div>
                  <p style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 500 }}>{msg}</p>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>
                    <Clock size={10} /> {time}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab: Security */}
      {activeTab === 'security' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginTop: 24 }}>
          <div className="card" style={{ padding: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <Key size={16} style={{ color: '#6366f1' }} />
              <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>Change Password</h3>
            </div>
            {['Current Password', 'New Password', 'Confirm Password'].map(lbl => (
              <div key={lbl} style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>{lbl}</label>
                <input type="password" className="input-field" placeholder="••••••••" style={{ padding: '10px 14px', fontSize: 13 }} />
              </div>
            ))}
            <button className="btn-primary" style={{ fontSize: 13, padding: '10px 20px', marginTop: 4 }}>Update Password</button>
          </div>

          <div className="card" style={{ padding: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <Shield size={16} style={{ color: '#10b981' }} />
              <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>Security Settings</h3>
            </div>
            {[
              { label: 'Two-Factor Authentication', desc: 'Add an extra layer of security', active: true },
              { label: 'Login Notifications',       desc: 'Get notified of new logins',    active: true },
              { label: 'API Access',                desc: 'Allow API key generation',      active: false },
              { label: 'Session Timeout',           desc: 'Auto-logout after 30 minutes',  active: true },
            ].map(({ label, desc, active }) => (
              <div key={label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid rgba(99,102,241,0.06)' }}>
                <div>
                  <p style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{label}</p>
                  <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{desc}</p>
                </div>
                <div style={{
                  width: 40, height: 22, borderRadius: 11, cursor: 'pointer',
                  background: active ? 'rgba(99,102,241,0.5)' : 'rgba(255,255,255,0.08)',
                  position: 'relative', border: active ? '1px solid rgba(99,102,241,0.5)' : '1px solid rgba(255,255,255,0.1)',
                  transition: 'all 0.3s',
                }}>
                  <div style={{
                    width: 16, height: 16, borderRadius: '50%', background: 'white',
                    position: 'absolute', top: 2, left: active ? 20 : 2,
                    transition: 'left 0.3s', boxShadow: '0 1px 4px rgba(0,0,0,0.4)',
                  }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
