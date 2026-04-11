import { useState } from 'react';
import {
  Bell, Shield, Palette, Database, Sliders, Save,
  Check, RefreshCw, Trash2, Download, Upload, AlertTriangle,
  Mail, Link2, ToggleLeft
} from 'lucide-react';

const SECTIONS = [
  { key: 'notifications', icon: Bell,          label: 'Notifications' },
  { key: 'alerts',        icon: AlertTriangle,  label: 'Alert Rules' },
  { key: 'appearance',    icon: Palette,        label: 'Appearance' },
  { key: 'integrations',  icon: Link2,          label: 'Integrations' },
  { key: 'data',          icon: Database,       label: 'Data & Retention' },
  { key: 'advanced',      icon: Sliders,        label: 'Advanced' },
];

function Toggle({ on, onChange }) {
  return (
    <div
      onClick={() => onChange(!on)}
      style={{
        width: 44, height: 24, borderRadius: 12, cursor: 'pointer', position: 'relative',
        background: on ? 'rgba(99,102,241,0.6)' : 'rgba(255,255,255,0.08)',
        border: on ? '1px solid rgba(99,102,241,0.6)' : '1px solid rgba(255,255,255,0.12)',
        transition: 'all 0.3s ease', flexShrink: 0,
      }}
    >
      <div style={{
        width: 18, height: 18, borderRadius: '50%', background: 'white',
        position: 'absolute', top: 2, left: on ? 22 : 2,
        transition: 'left 0.3s ease', boxShadow: '0 1px 4px rgba(0,0,0,0.4)',
      }} />
    </div>
  );
}

function SettingRow({ label, desc, children }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '14px 0', borderBottom: '1px solid rgba(99,102,241,0.06)',
      gap: 16,
    }}>
      <div style={{ flex: 1 }}>
        <p style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{label}</p>
        {desc && <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{desc}</p>}
      </div>
      {children}
    </div>
  );
}

function SectionCard({ title, children }) {
  return (
    <div className="card" style={{ padding: 24, marginBottom: 20 }}>
      <h3 style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 2 }}>{title}</h3>
      <div>{children}</div>
    </div>
  );
}

// ── Standalone component to avoid hook-in-map violation ─────────────────────
function AdvancedToggleRow({ label, desc, defaultValue }) {
  const [on, setOn] = useState(defaultValue);
  return (
    <SettingRow label={label} desc={desc}>
      <Toggle on={on} onChange={setOn} />
    </SettingRow>
  );
}

const ADVANCED_SETTINGS = [
  { label: 'Debug Mode',             desc: 'Enable verbose logging across all services',          default: false },
  { label: 'Beta Features',          desc: 'Access experimental features before stable release',  default: false },
  { label: 'Telemetry Sharing',      desc: 'Share anonymized usage data to improve PulseOps',    default: true  },
  { label: 'Multi-Region Failover',  desc: 'Auto-failover to secondary region on primary outage', default: false },
  { label: 'High Availability Mode', desc: 'Run services in HA mode (requires 3+ node cluster)', default: false },
  { label: 'Rate Limiter Override',  desc: 'Bypass API Gateway rate limits for internal services',default: true  },
];

export default function Settings() {
  const [section, setSection] = useState('notifications');
  const [saved, setSaved] = useState(false);

  // ── Notifications state
  const [notifs, setNotifs] = useState({
    emailAlerts: true, slackAlerts: true, smsAlerts: false,
    anomalyDetected: true, serviceDown: true, highLatency: true,
    dailyDigest: false, weeklyReport: true,
  });

  // ── Alert rules state
  const [alertRules, setAlertRules] = useState({
    latencyThreshold: 300,
    errorRateThreshold: 0.5,
    cpuThreshold: 85,
    memThreshold: 90,
    anomalyScore: 0.85,
  });

  // ── Appearance state
  const [appearance, setAppearance] = useState({
    theme: 'dark', accentColor: '#6366f1', compactMode: false,
    showAnimations: true, chartRefreshRate: 3,
  });

  // ── Integrations state
  const [integrations, setIntegrations] = useState({
    slackWebhook:    'https://hooks.slack.com/services/T00…',
    pagerDutyKey:    '',
    emailRecipients: 'sameer@pulseops.io',
    prometheusUrl:   'http://localhost:9090',
  });

  // ── Retention state
  const [retention, setRetention] = useState({
    metricsRetention:      '30',
    logsRetention:         '14',
    tracesRetention:       '7',
    alertHistoryRetention: '90',
    autoArchive: true,
  });

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const ACCENT_COLORS = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ec4899'];

  return (
    <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
      {/* Sidebar nav */}
      <div className="card" style={{ padding: 8, minWidth: 200, flexShrink: 0, position: 'sticky', top: 88 }}>
        {SECTIONS.map(({ key, icon: Icon, label }) => (
          <button
            key={key}
            onClick={() => setSection(key)}
            style={{
              display: 'flex', alignItems: 'center', gap: 10, width: '100%',
              padding: '10px 14px', borderRadius: 10, cursor: 'pointer',
              background: section === key ? 'rgba(99,102,241,0.15)' : 'transparent',
              border: section === key ? '1px solid rgba(99,102,241,0.3)' : '1px solid transparent',
              color: section === key ? 'var(--text-primary)' : 'var(--text-muted)',
              fontSize: 13, fontWeight: section === key ? 600 : 400,
              transition: 'all 0.2s ease', fontFamily: 'Inter, sans-serif', marginBottom: 2,
            }}
          >
            <Icon size={15} style={{ color: section === key ? '#6366f1' : 'var(--text-muted)' }} />
            {label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{ flex: 1 }}>

        {/* ── Notifications ── */}
        {section === 'notifications' && (
          <>
            <SectionCard title="Delivery Channels">
              <SettingRow label="Email Alerts" desc="Receive alerts via email">
                <Toggle on={notifs.emailAlerts} onChange={v => setNotifs({ ...notifs, emailAlerts: v })} />
              </SettingRow>
              <SettingRow label="Slack Notifications" desc="Push alerts to your Slack workspace">
                <Toggle on={notifs.slackAlerts} onChange={v => setNotifs({ ...notifs, slackAlerts: v })} />
              </SettingRow>
              <SettingRow label="SMS Alerts" desc="Critical-only text messages">
                <Toggle on={notifs.smsAlerts} onChange={v => setNotifs({ ...notifs, smsAlerts: v })} />
              </SettingRow>
            </SectionCard>

            <SectionCard title="Alert Types">
              {[
                { key: 'anomalyDetected', label: 'ML Anomaly Detected',     desc: 'Triggered when anomaly score exceeds threshold' },
                { key: 'serviceDown',     label: 'Service Down',             desc: 'Immediate notification when a service fails' },
                { key: 'highLatency',     label: 'High Latency Alert',       desc: 'When p95 latency breaches configured SLO' },
                { key: 'dailyDigest',     label: 'Daily Digest',             desc: 'Summary of all events, sent at 08:00 UTC' },
                { key: 'weeklyReport',    label: 'Weekly Performance Report', desc: 'Full analytics PDF every Monday morning' },
              ].map(({ key, label, desc }) => (
                <SettingRow key={key} label={label} desc={desc}>
                  <Toggle on={notifs[key]} onChange={v => setNotifs({ ...notifs, [key]: v })} />
                </SettingRow>
              ))}
            </SectionCard>
          </>
        )}

        {/* ── Alert Rules ── */}
        {section === 'alerts' && (
          <SectionCard title="Threshold Configuration">
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 16, paddingTop: 8 }}>
              Configure the thresholds that trigger automated alerting across your services.
            </p>
            {[
              { key: 'latencyThreshold',   label: 'Latency Threshold (p95)', unit: 'ms',  min: 50,  max: 2000, step: 10   },
              { key: 'errorRateThreshold', label: 'Error Rate Threshold',    unit: '%',   min: 0.1, max: 5,    step: 0.1  },
              { key: 'cpuThreshold',       label: 'CPU Usage Threshold',     unit: '%',   min: 50,  max: 100,  step: 1    },
              { key: 'memThreshold',       label: 'Memory Usage Threshold',  unit: '%',   min: 50,  max: 100,  step: 1    },
              { key: 'anomalyScore',       label: 'ML Anomaly Score',        unit: '',    min: 0.5, max: 1,    step: 0.01 },
            ].map(({ key, label, unit, min, max, step }) => (
              <div key={key} style={{ padding: '16px 0', borderBottom: '1px solid rgba(99,102,241,0.06)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <p style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{label}</p>
                  <span style={{
                    fontSize: 13, fontWeight: 700, fontFamily: 'JetBrains Mono, monospace',
                    background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.25)',
                    padding: '2px 10px', borderRadius: 8, color: '#6366f1',
                  }}>
                    {alertRules[key]}{unit}
                  </span>
                </div>
                <input
                  type="range" min={min} max={max} step={step}
                  value={alertRules[key]}
                  onChange={e => setAlertRules({ ...alertRules, [key]: parseFloat(e.target.value) })}
                  style={{ width: '100%', accentColor: '#6366f1', cursor: 'pointer' }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{min}{unit}</span>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{max}{unit}</span>
                </div>
              </div>
            ))}
          </SectionCard>
        )}

        {/* ── Appearance ── */}
        {section === 'appearance' && (
          <SectionCard title="Theme & Colors">
            <SettingRow label="Theme" desc="Currently only dark mode is supported">
              <div style={{ display: 'flex', gap: 8 }}>
                {['dark', 'darker'].map(t => (
                  <button
                    key={t}
                    onClick={() => setAppearance({ ...appearance, theme: t })}
                    style={{
                      padding: '6px 14px', borderRadius: 8, fontSize: 12, cursor: 'pointer',
                      background: appearance.theme === t ? 'rgba(99,102,241,0.2)' : 'transparent',
                      border: appearance.theme === t ? '1px solid rgba(99,102,241,0.4)' : '1px solid var(--border-default)',
                      color: appearance.theme === t ? 'var(--text-primary)' : 'var(--text-muted)',
                      fontFamily: 'Inter, sans-serif', textTransform: 'capitalize',
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </SettingRow>

            <SettingRow label="Accent Color" desc="Primary highlight color across the UI">
              <div style={{ display: 'flex', gap: 8 }}>
                {ACCENT_COLORS.map(c => (
                  <div
                    key={c}
                    onClick={() => setAppearance({ ...appearance, accentColor: c })}
                    style={{
                      width: 24, height: 24, borderRadius: '50%', background: c, cursor: 'pointer',
                      border: appearance.accentColor === c ? '2px solid white' : '2px solid transparent',
                      boxShadow: appearance.accentColor === c ? `0 0 8px ${c}` : 'none',
                      transition: 'all 0.2s ease',
                    }}
                  />
                ))}
              </div>
            </SettingRow>

            <SettingRow label="Compact Mode" desc="Reduce padding for denser information display">
              <Toggle on={appearance.compactMode} onChange={v => setAppearance({ ...appearance, compactMode: v })} />
            </SettingRow>
            <SettingRow label="Animations" desc="Enable micro-animations and transitions">
              <Toggle on={appearance.showAnimations} onChange={v => setAppearance({ ...appearance, showAnimations: v })} />
            </SettingRow>

            <SettingRow label="Chart Refresh Rate" desc="How often live charts update (seconds)">
              <select
                value={appearance.chartRefreshRate}
                onChange={e => setAppearance({ ...appearance, chartRefreshRate: parseInt(e.target.value) })}
                style={{
                  padding: '7px 12px', borderRadius: 10, fontSize: 13,
                  background: 'rgba(15,23,42,0.8)', border: '1px solid rgba(99,102,241,0.2)',
                  color: 'var(--text-primary)', cursor: 'pointer', fontFamily: 'Inter, sans-serif',
                }}
              >
                {[1, 3, 5, 10, 30].map(v => <option key={v} value={v} style={{ background: '#0d1117' }}>{v}s</option>)}
              </select>
            </SettingRow>
          </SectionCard>
        )}

        {/* ── Integrations ── */}
        {section === 'integrations' && (
          <>
            <SectionCard title="Communication Channels">
              {[
                { icon: Mail,  label: 'Slack Incoming Webhook URL', key: 'slackWebhook',    placeholder: 'https://hooks.slack.com/services/…', iconColor: '#7c3aed' },
                { icon: Mail,  label: 'Email Recipients',           key: 'emailRecipients', placeholder: 'ops@company.com, team@company.com',   iconColor: '#6366f1' },
              ].map(({ icon: Icon, label, key, placeholder, iconColor }) => (
                <div key={key} style={{ padding: '14px 0', borderBottom: '1px solid rgba(99,102,241,0.06)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    <Icon size={14} style={{ color: iconColor }} />
                    <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{label}</label>
                  </div>
                  <input
                    className="input-field"
                    placeholder={placeholder}
                    value={integrations[key]}
                    onChange={e => setIntegrations({ ...integrations, [key]: e.target.value })}
                    style={{ fontSize: 12, fontFamily: 'JetBrains Mono, monospace', padding: '10px 14px' }}
                  />
                </div>
              ))}
            </SectionCard>

            <SectionCard title="Backend Connections">
              {[
                { label: 'PagerDuty Integration Key', key: 'pagerDutyKey',  placeholder: 'pd-key-…' },
                { label: 'Prometheus URL',            key: 'prometheusUrl', placeholder: 'http://prometheus:9090' },
              ].map(({ label, key, placeholder }) => (
                <div key={key} style={{ padding: '14px 0', borderBottom: '1px solid rgba(99,102,241,0.06)' }}>
                  <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', display: 'block', marginBottom: 8 }}>
                    {label}
                  </label>
                  <input
                    className="input-field"
                    placeholder={placeholder}
                    value={integrations[key]}
                    onChange={e => setIntegrations({ ...integrations, [key]: e.target.value })}
                    style={{ fontSize: 12, fontFamily: 'JetBrains Mono, monospace', padding: '10px 14px' }}
                  />
                </div>
              ))}

              <div style={{ marginTop: 20, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button className="btn-primary" style={{ fontSize: 12, padding: '8px 18px' }}>
                  Test Connections
                </button>
                <button className="btn-ghost" style={{ fontSize: 12, padding: '8px 18px' }}>
                  Reset Defaults
                </button>
              </div>
            </SectionCard>
          </>
        )}

        {/* ── Data & Retention ── */}
        {section === 'data' && (
          <>
            <SectionCard title="Retention Policies">
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 16, paddingTop: 8 }}>
                Configure how long different data types are retained. Longer retention increases storage costs.
              </p>
              {[
                { key: 'metricsRetention',      label: 'Metrics Retention',       unit: 'days' },
                { key: 'logsRetention',         label: 'Logs Retention',          unit: 'days' },
                { key: 'tracesRetention',       label: 'Distributed Traces',      unit: 'days' },
                { key: 'alertHistoryRetention', label: 'Alert History Retention', unit: 'days' },
              ].map(({ key, label }) => (
                <SettingRow key={key} label={label} desc={`Currently: ${retention[key]} days`}>
                  <select
                    value={retention[key]}
                    onChange={e => setRetention({ ...retention, [key]: e.target.value })}
                    style={{
                      padding: '7px 12px', borderRadius: 10, fontSize: 12,
                      background: 'rgba(15,23,42,0.8)', border: '1px solid rgba(99,102,241,0.2)',
                      color: 'var(--text-primary)', cursor: 'pointer', fontFamily: 'JetBrains Mono, monospace',
                    }}
                  >
                    {['7', '14', '30', '60', '90', '180', '365'].map(v => (
                      <option key={v} value={v} style={{ background: '#0d1117' }}>{v}d</option>
                    ))}
                  </select>
                </SettingRow>
              ))}
              <SettingRow label="Auto-Archive" desc="Automatically compress data older than retention period">
                <Toggle on={retention.autoArchive} onChange={v => setRetention({ ...retention, autoArchive: v })} />
              </SettingRow>
            </SectionCard>

            <SectionCard title="Data Management">
              <div style={{ display: 'flex', gap: 12, paddingTop: 8, flexWrap: 'wrap' }}>
                <button className="btn-ghost" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                  <Download size={13} /> Export All Data
                </button>
                <button className="btn-ghost" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                  <Upload size={13} /> Import Configuration
                </button>
                <button className="btn-ghost" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                  <RefreshCw size={13} /> Purge Cache
                </button>
                <button
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6, fontSize: 12,
                    padding: '8px 18px', borderRadius: 10, cursor: 'pointer',
                    background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
                    color: '#ef4444', fontFamily: 'Inter, sans-serif',
                  }}
                >
                  <Trash2 size={13} /> Delete All Historical Data
                </button>
              </div>
            </SectionCard>
          </>
        )}

        {/* ── Advanced ── */}
        {/* Each toggle row is its own component so useState is NOT called inside a .map() */}
        {section === 'advanced' && (
          <SectionCard title="Advanced Platform Settings">
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4, paddingTop: 8 }}>
              These settings affect low-level platform behavior. Change with caution.
            </p>

            {ADVANCED_SETTINGS.map(({ label, desc, default: def }) => (
              <AdvancedToggleRow key={label} label={label} desc={desc} defaultValue={def} />
            ))}

            <div style={{ marginTop: 20, padding: '16px', borderRadius: 12, background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.2)' }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <AlertTriangle size={15} style={{ color: '#f59e0b', marginTop: 1, flexShrink: 0 }} />
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  Advanced settings may impact system stability. Ensure you understand the implications before making changes in a production environment.
                </p>
              </div>
            </div>
          </SectionCard>
        )}

        {/* Save button */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
          {saved && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#10b981', padding: '10px 16px', background: 'rgba(16,185,129,0.1)', borderRadius: 10, border: '1px solid rgba(16,185,129,0.3)' }}>
              <Check size={14} /> Saved successfully
            </div>
          )}
          <button
            onClick={handleSave}
            className="btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}
          >
            <Save size={14} /> Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
