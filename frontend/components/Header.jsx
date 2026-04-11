import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { Bell, Search, ChevronDown, Check, AlertTriangle, Info, X } from 'lucide-react';

const PAGE_TITLES = {
  '/':          { title: 'Dashboard',  sub: 'System overview & real-time metrics' },
  '/analytics': { title: 'Analytics',  sub: 'Deep-dive performance analysis' },
  '/services':  { title: 'Services',   sub: 'Microservices health & topology' },
  '/profile':   { title: 'Profile',    sub: 'Your account & preferences' },
  '/settings':  { title: 'Settings',   sub: 'Platform configuration' },
};

const MOCK_NOTIFICATIONS = [
  { id: 1, type: 'warning', msg: 'ML Service CPU spike detected', time: '2m ago',  read: false },
  { id: 2, type: 'success', msg: 'Database backup completed',     time: '18m ago', read: false },
  { id: 3, type: 'info',    msg: 'Model v2.4.1 deployed',         time: '1h ago',  read: true  },
  { id: 4, type: 'error',   msg: 'Alert rule #12 triggered',      time: '2h ago',  read: true  },
];

export default function Header({ user }) {
  const router = useRouter();
  const meta = PAGE_TITLES[router.pathname] || { title: 'PulseOps', sub: '' };
  const [showNotifs, setShowNotifs] = useState(false);
  const [notifs, setNotifs] = useState(MOCK_NOTIFICATIONS);
  const unread = notifs.filter(n => !n.read).length;
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setShowNotifs(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const markAllRead = () => setNotifs(notifs.map(n => ({ ...n, read: true })));

  const typeIcon = (type) => {
    const map = {
      warning: <AlertTriangle size={14} className="text-yellow-400" />,
      success: <Check size={14} className="text-green-400" />,
      info:    <Info size={14} className="text-blue-400" />,
      error:   <X size={14} className="text-red-400" />,
    };
    return map[type] || map.info;
  };

  return (
    <header
      className="sticky top-0 z-40 flex items-center justify-between px-6 py-4"
      style={{
        background: 'rgba(5, 8, 22, 0.85)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--border-default)',
        minHeight: 72,
      }}
    >
      {/* Left – page title */}
      <div>
        <h2 className="font-display font-bold text-xl" style={{ color: 'var(--text-primary)' }}>
          {meta.title}
        </h2>
        <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{meta.sub}</p>
      </div>

      {/* Right */}
      <div className="flex items-center gap-3">
        {/* Search */}
        <div
          className="hidden md:flex items-center gap-2 rounded-xl px-3 py-2"
          style={{ background: 'rgba(15,23,42,0.6)', border: '1px solid var(--border-default)', minWidth: 200 }}
        >
          <Search size={14} style={{ color: 'var(--text-muted)' }} />
          <input
            className="bg-transparent text-sm outline-none flex-1"
            style={{ color: 'var(--text-secondary)', fontFamily: 'Inter, sans-serif' }}
            placeholder="Search services..."
          />
          <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: 'rgba(99,102,241,0.1)', color: 'var(--text-muted)' }}>⌘K</span>
        </div>

        {/* Notifications */}
        <div ref={ref} className="relative">
          <button
            onClick={() => setShowNotifs(!showNotifs)}
            className="relative flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-200 hover:bg-indigo-500/10"
            style={{ border: '1px solid var(--border-default)', color: 'var(--text-secondary)' }}
          >
            <Bell size={17} />
            {unread > 0 && (
              <span
                className="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-xs font-bold text-white"
                style={{ background: 'var(--accent-danger)', fontSize: 10 }}
              >
                {unread}
              </span>
            )}
          </button>

          {showNotifs && (
            <div
              className="absolute right-0 mt-2 w-80 rounded-2xl overflow-hidden shadow-2xl"
              style={{ background: '#0d1117', border: '1px solid var(--border-glow)', zIndex: 100 }}
            >
              <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: '1px solid var(--border-default)' }}>
                <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>Notifications</span>
                <button onClick={markAllRead} className="text-xs hover:text-indigo-400 transition-colors" style={{ color: 'var(--text-muted)' }}>
                  Mark all read
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto">
                {notifs.map(n => (
                  <div
                    key={n.id}
                    className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-indigo-500/5"
                    style={{ borderBottom: '1px solid rgba(99,102,241,0.06)', opacity: n.read ? 0.5 : 1 }}
                  >
                    <div className="mt-0.5 w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0"
                      style={{ background: 'rgba(99,102,241,0.1)' }}>
                      {typeIcon(n.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm" style={{ color: 'var(--text-primary)' }}>{n.msg}</p>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{n.time}</p>
                    </div>
                    {!n.read && (
                      <div className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0" style={{ background: 'var(--accent-primary)' }} />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User avatar */}
        <Link
          href="/profile"
          className="flex items-center gap-2 rounded-xl px-3 py-2 transition-all duration-200 hover:bg-indigo-500/10"
          style={{ border: '1px solid var(--border-default)' }}
        >
          <div
            className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs text-white flex-shrink-0"
            style={{ background: 'var(--gradient-primary)' }}
          >
            {user?.name ? user.name[0].toUpperCase() : 'U'}
          </div>
          <span className="hidden md:block text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
            {user?.name || 'User'}
          </span>
          <ChevronDown size={12} style={{ color: 'var(--text-muted)' }} />
        </Link>
      </div>
    </header>
  );
}
