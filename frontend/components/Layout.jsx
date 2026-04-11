import { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';

export default function Layout({ children }) {
  const [user, setUser] = useState(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('pulseops_user');
        if (stored) setUser(JSON.parse(stored));
        else setUser({ name: 'Sameer Dhande', email: 'sameer@pulseops.io', role: 'Platform Engineer' });
      } catch {
        setUser({ name: 'Sameer Dhande', email: 'sameer@pulseops.io', role: 'Platform Engineer' });
      }
    }
  }, []);

  return (
    <div className="layout-root">
      {/* Subtle animated background orbs */}
      <div style={{
        position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0, overflow: 'hidden',
      }}>
        <div style={{
          position: 'absolute', width: 600, height: 600, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(99,102,241,0.08) 0%, transparent 70%)',
          top: -200, left: -100, animation: 'float 8s ease-in-out infinite',
        }} />
        <div style={{
          position: 'absolute', width: 500, height: 500, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(139,92,246,0.06) 0%, transparent 70%)',
          bottom: -100, right: -50, animation: 'float 10s ease-in-out infinite reverse',
        }} />
      </div>

      <Sidebar user={user} />

      <div className="main-content" style={{ position: 'relative', zIndex: 1 }}>
        <Header user={user} />
        <main style={{ flex: 1, padding: '28px 32px', maxWidth: 1400 }}>
          {children}
        </main>
      </div>
    </div>
  );
}
