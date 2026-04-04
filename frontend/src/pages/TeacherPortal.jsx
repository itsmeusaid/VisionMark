import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LogIn, LogOut, Video, VideoOff, Save, RefreshCw,
  Trash2, Users, CheckCircle2, AlertCircle, Loader2,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import * as api from '@/lib/api';

// ── Login Screen ────────────────────────────────────────────

function LoginForm({ onLogin }) {
  const [subjects, setSubjects] = useState([]);
  const [subject, setSubject] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.getSubjects().then((d) => setSubjects(d.subjects)).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.teacherLogin(subject, password);
      onLogin(subject);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center px-4">
      <div className="spotlight-mesh bg-gradient-to-br from-accent/20 to-transparent top-[-200px] left-1/3 absolute" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <Card className="w-[400px] overflow-hidden">
          <CardHeader className="border-b border-white/[0.06] bg-white/[0.02]">
            <CardTitle className="flex items-center gap-2">
              <LogIn className="w-5 h-5 text-accent" />
              Teacher Login
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-mono text-white/40 uppercase tracking-wider">
                  Subject
                </label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.08]
                             text-white font-body text-sm focus:outline-none focus:border-accent/40
                             focus:ring-1 focus:ring-accent/20 transition-all"
                >
                  <option value="" className="bg-surface">Select subject...</option>
                  {subjects.map((s) => (
                    <option key={s} value={s} className="bg-surface">{s}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-mono text-white/40 uppercase tracking-wider">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.08]
                             text-white font-body text-sm placeholder:text-white/20
                             focus:outline-none focus:border-accent/40 focus:ring-1 focus:ring-accent/20
                             transition-all"
                />
              </div>

              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-danger/10 border border-danger/20"
                >
                  <AlertCircle className="w-4 h-4 text-danger" />
                  <span className="text-xs text-danger">{error}</span>
                </motion.div>
              )}

              <Button type="submit" className="w-full" disabled={loading || !subject}>
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
                Access Dashboard
              </Button>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

// ── Dashboard ───────────────────────────────────────────────

function Dashboard({ subject, onLogout }) {
  const [tab, setTab] = useState('camera'); // 'camera' | 'records'
  const [scanning, setScanning] = useState(false);
  const [status, setStatus] = useState({ text: 'Idle', color: 'gray', detected: [] });
  const [stats, setStats] = useState([]);
  const [saving, setSaving] = useState(false);
  const [notification, setNotification] = useState(null);
  const pollRef = useRef(null);

  const notify = (msg, type = 'info') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3000);
  };

  // Poll camera status while scanning
  useEffect(() => {
    if (scanning) {
      pollRef.current = setInterval(async () => {
        try {
          const s = await api.getCameraStatus();
          setStatus({ text: s.status_text, color: s.status_color, detected: s.detected });
        } catch {}
      }, 500);
    }
    return () => clearInterval(pollRef.current);
  }, [scanning]);

  const toggleScan = async () => {
    try {
      if (!scanning) {
        await api.startCamera();
        setScanning(true);
      } else {
        await api.stopCamera();
        setScanning(false);
        setStatus({ text: 'Stopped', color: 'gray', detected: status.detected });
      }
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleSave = async () => {
    if (status.detected.length === 0) {
      notify('No students detected yet!', 'warn');
      return;
    }
    setSaving(true);
    try {
      const res = await api.saveAttendance(subject);
      notify(`Saved! ${res.count} student(s) recorded.`, 'success');
      setStatus((s) => ({ ...s, detected: [] }));
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const loadStats = useCallback(async () => {
    try {
      const res = await api.getAttendanceStats(subject);
      setStats(res.stats || []);
    } catch {
      setStats([]);
    }
  }, [subject]);

  useEffect(() => {
    if (tab === 'records') loadStats();
  }, [tab, loadStats]);

  const handleClear = async () => {
    if (!window.confirm('This will DELETE ALL attendance data for this subject. Continue?')) return;
    try {
      await api.clearAttendance(subject);
      notify('Sheet data cleared.', 'success');
      loadStats();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const statusColors = {
    green: 'text-emerald-400',
    red: 'text-danger',
    gray: 'text-white/40',
  };

  return (
    <div className="min-h-screen bg-surface">
      {/* ── Top Bar ───────────────────────────────────── */}
      <div className="flex items-center justify-between px-8 py-5 border-b border-white/[0.06] bg-white/[0.02]">
        <div className="flex items-center gap-4 pl-14">
          <div className="px-3 py-1 rounded-lg bg-accent/10 border border-accent/20">
            <span className="text-xs font-mono text-accent tracking-wider">{subject}</span>
          </div>
          <h1 className="text-xl font-display font-bold text-white tracking-tight">
            Teacher Dashboard
          </h1>
        </div>
        <Button variant="ghost" size="sm" onClick={onLogout}>
          <LogOut className="w-4 h-4" /> Logout
        </Button>
      </div>

      {/* ── Notification Toast ─────────────────────────── */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-20 right-6 z-50 px-5 py-3 rounded-xl border backdrop-blur-xl font-body text-sm
              ${notification.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : ''}
              ${notification.type === 'error' ? 'bg-danger/10 border-danger/20 text-danger' : ''}
              ${notification.type === 'warn' ? 'bg-warning/10 border-warning/20 text-warning' : ''}
              ${notification.type === 'info' ? 'bg-accent/10 border-accent/20 text-accent' : ''}
            `}
          >
            {notification.msg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Tab Switcher ───────────────────────────────── */}
      <div className="flex gap-1 px-8 pt-6 pl-[4.5rem]">
        {[
          { key: 'camera', label: 'Take Attendance', icon: Video },
          { key: 'records', label: 'View Records', icon: Users },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-display font-medium transition-all
                ${active
                  ? 'bg-accent/10 text-accent border border-accent/20'
                  : 'text-white/40 hover:text-white/60 hover:bg-white/[0.03]'}
              `}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ── Content ────────────────────────────────────── */}
      <div className="px-8 py-6 pl-[4.5rem]">
        <AnimatePresence mode="wait">
          {tab === 'camera' ? (
            <motion.div
              key="camera"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="grid lg:grid-cols-[1fr_340px] gap-6"
            >
              {/* Video Feed */}
              <Card>
                <CardHeader className="border-b border-white/[0.06] py-4">
                  <CardTitle className="text-base flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${scanning ? 'bg-emerald-400 animate-pulse' : 'bg-white/20'}`} />
                    Live Monitor
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="relative aspect-video bg-black rounded-b-2xl overflow-hidden">
                    {scanning ? (
                      <img
                        src={api.getCameraFeedURL()}
                        alt="Camera Feed"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full gap-3">
                        <VideoOff className="w-12 h-12 text-white/10" />
                        <p className="text-sm text-white/20 font-body">Camera off</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Controls Panel */}
              <div className="space-y-5">
                <Card className="p-5 space-y-4">
                  <h3 className="font-display font-semibold text-white text-sm tracking-tight">
                    Controls
                  </h3>

                  {/* Status */}
                  <div className="px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                    <p className={`text-sm font-mono ${statusColors[status.color] || 'text-white/40'}`}>
                      {status.text}
                    </p>
                  </div>

                  {/* Detected List */}
                  {status.detected.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-mono text-white/30 uppercase tracking-wider">
                        Detected ({status.detected.length})
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {status.detected.map((name) => (
                          <span
                            key={name}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20
                                       text-xs font-mono text-emerald-400"
                          >
                            {name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Buttons */}
                  <div className="space-y-2.5 pt-2">
                    <Button
                      onClick={toggleScan}
                      variant={scanning ? 'danger' : 'primary'}
                      className="w-full"
                    >
                      {scanning ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4" />}
                      {scanning ? 'Stop Scan' : 'Start Scan'}
                    </Button>

                    <Button
                      onClick={handleSave}
                      variant="secondary"
                      className="w-full"
                      disabled={saving}
                    >
                      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      Save to Sheet
                    </Button>
                  </div>
                </Card>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="records"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <Card>
                <CardHeader className="border-b border-white/[0.06] flex flex-row items-center justify-between">
                  <CardTitle>Class Summary</CardTitle>
                  <div className="flex gap-2">
                    <Button variant="secondary" size="sm" onClick={loadStats}>
                      <RefreshCw className="w-3.5 h-3.5" /> Refresh
                    </Button>
                    <Button variant="danger" size="sm" onClick={handleClear}>
                      <Trash2 className="w-3.5 h-3.5" /> Reset
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="pt-4 overflow-x-auto">
                  {stats.length === 0 ? (
                    <p className="text-center py-10 text-white/30 font-body">No records found.</p>
                  ) : (
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-white/[0.06]">
                          <th className="text-left py-3 px-4 font-mono text-[11px] text-white/30 uppercase tracking-wider">
                            Student
                          </th>
                          <th className="text-center py-3 px-4 font-mono text-[11px] text-white/30 uppercase tracking-wider">
                            Present
                          </th>
                          <th className="text-center py-3 px-4 font-mono text-[11px] text-white/30 uppercase tracking-wider">
                            Total
                          </th>
                          <th className="text-right py-3 px-4 font-mono text-[11px] text-white/30 uppercase tracking-wider">
                            Percentage
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.map((row, i) => (
                          <tr
                            key={i}
                            className="border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors"
                          >
                            <td className="py-3 px-4 font-body text-white/80">{row['Student Name']}</td>
                            <td className="py-3 px-4 text-center font-mono text-white/60">
                              {row['Total Present']}
                            </td>
                            <td className="py-3 px-4 text-center font-mono text-white/60">
                              {row['Total Days']}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <span
                                className={`font-mono font-medium ${
                                  row.Percentage >= 75
                                    ? 'text-emerald-400'
                                    : row.Percentage >= 50
                                    ? 'text-warning'
                                    : 'text-danger'
                                }`}
                              >
                                {row.Percentage}%
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ── Page Wrapper ─────────────────────────────────────────────

export default function TeacherPortal() {
  const [subject, setSubject] = useState(null);
  const navigate = useNavigate();

  if (!subject) {
    return <LoginForm onLogin={setSubject} />;
  }

  return (
    <Dashboard
      subject={subject}
      onLogout={() => {
        setSubject(null);
        navigate('/teacher');
      }}
    />
  );
}
