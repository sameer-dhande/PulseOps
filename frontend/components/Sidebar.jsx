import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import {
  LayoutDashboard, BarChart3, Server, Settings, User,
  Activity, Zap, ChevronLeft, ChevronRight, LogOut, Bell
} from 'lucide-react';

const NAV_ITEMS = [
  { href: '/',          icon: LayoutDashboard, label: 'Dashboard',  badge: null },
  { href: '/analytics', icon: BarChart3,       label: 'Analytics',  badge: 'Live' },
  { href: '/services',  icon: Server,          label: 'Services',   badge: '9' },
  { href: '/profile',   icon: User,            label: 'Profile',    badge: null },
  { href: '/settings',  icon: Settings,        label: 'Settings',   badge: null },
];

export default function Sidebar({ user }) {
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('pulseops_user');
    }
    router.push('/login');
  };

  return (
    <aside
      className="sidebar glass flex flex-col"
      style={{ width: collapsed ? 72 : 260, transition: 'width 0.3s ease' }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b" style={{ borderColor: 'var(--border-default)', minHeight: 72 }}>
        <div
          className="flex items-center justify-center rounded-xl flex-shrink-0"
          style={{
            width: 40, height: 40,
            background: 'var(--gradient-primary)',
            boxShadow: '0 0 20px rgba(99,102,241,0.5)',
          }}
        >
          <Activity size={20} color="white" />
        </div>
        {!collapsed && (
          <div className="animate-fade-in-up overflow-hidden">
            <h1 className="font-display font-bold text-lg leading-none gradient-text">PulseOps</h1>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Observability Platform</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ href, icon: Icon, label, badge }, i) => {
          const active = router.pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 rounded-xl px-3 py-3 transition-all duration-200 group relative"
              style={{
                background: active ? 'rgba(99,102,241,0.15)' : 'transparent',
                border: active ? '1px solid rgba(99,102,241,0.3)' : '1px solid transparent',
                animationDelay: `${i * 0.05}s`,
              }}
            >
              <div
                className="flex-shrink-0 flex items-center justify-center rounded-lg transition-all duration-200"
                style={{
                  width: 34, height: 34,
                  background: active ? 'rgba(99,102,241,0.2)' : 'rgba(255,255,255,0.04)',
                  color: active ? '#6366f1' : 'var(--text-secondary)',
                }}
              >
                <Icon size={17} />
              </div>

              {!collapsed && (
                <span
                  className="text-sm font-medium flex-1"
                  style={{ color: active ? 'var(--text-primary)' : 'var(--text-secondary)' }}
                >
                  {label}
                </span>
              )}

              {!collapsed && badge && (
                <span
                  className="text-xs font-bold px-1.5 py-0.5 rounded-md"
                  style={{
                    background: badge === 'Live' ? 'rgba(16,185,129,0.15)' : 'rgba(99,102,241,0.15)',
                    color:      badge === 'Live' ? '#10b981' : '#6366f1',
                  }}
                >
                  {badge}
                </span>
              )}

              {/* Active line */}
              {active && (
                <div
                  className="absolute left-0 top-1/2 -translate-y-1/2 rounded-r-full"
                  style={{ width: 3, height: 20, background: 'var(--accent-primary)' }}
                />
              )}

              {/* Tooltip when collapsed */}
              {collapsed && (
                <div
                  className="absolute left-16 px-2 py-1 rounded-lg text-xs font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none z-50 transition-opacity"
                  style={{ background: '#1e293b', color: 'var(--text-primary)', border: '1px solid var(--border-default)' }}
                >
                  {label}
                </div>
              )}
            </Link>
          );
        })}
      </nav>

      {/* User info + logout */}
      <div className="px-3 py-4 border-t" style={{ borderColor: 'var(--border-default)' }}>
        {!collapsed && user && (
          <div className="flex items-center gap-3 px-2 mb-3">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0"
              style={{ background: 'var(--gradient-primary)', color: 'white' }}
            >
              {user.name ? user.name[0].toUpperCase() : 'U'}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                {user.name || 'User'}
              </p>
              <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                {user.role || 'Observer'}
              </p>
            </div>
          </div>
        )}

        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full rounded-xl px-3 py-2.5 transition-all duration-200 hover:bg-red-500/10 group"
          style={{ color: 'var(--text-secondary)' }}
        >
          <LogOut size={17} className="group-hover:text-red-400 transition-colors flex-shrink-0" />
          {!collapsed && (
            <span className="text-sm font-medium group-hover:text-red-400 transition-colors">
              Sign Out
            </span>
          )}
        </button>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 w-6 h-6 rounded-full flex items-center justify-center z-10 transition-all duration-200 hover:scale-110"
        style={{ background: '#1e293b', border: '1px solid var(--border-glow)', color: 'var(--accent-primary)' }}
      >
        {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>
    </aside>
  );
}
