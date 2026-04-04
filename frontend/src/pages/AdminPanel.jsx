import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Shield, Lock, Plus, Trash2, CloudDownload,
  LogOut, Loader2, AlertCircle, CheckCircle2,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import * as api from '@/lib/api';

function AdminLogin({ onAuth }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.adminLogin(password);
      onAuth(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center px-4">
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="w-[400px]">
          <CardHeader className="border-b border-danger/10 bg-danger/[0.03]">
            <CardTitle className="flex items-center gap-2 text-danger">
              <Shield className="w-5 h-5" /> Admin Restricted Area
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={submit} className="space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-mono text-white/40 uppercase tracking-wider">
                  Admin Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.08]
                             text-white font-body text-sm placeholder:text-white/20
                             focus:outline-none focus:border-danger/40 focus:ring-1 focus:ring-danger/20"
                />
              </div>
              {error && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-danger/10 border border-danger/20">
                  <AlertCircle className="w-4 h-4 text-danger" />
                  <span className="text-xs text-danger">{error}</span>
                </div>
              )}
              <Button type="submit" className="w-full bg-danger/80 hover:bg-danger shadow-none" disabled={loading}>
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                Unlock Settings
              </Button>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

function AdminDashboard({ onLogout }) {
  const [subjects, setSubjects] = useState({});
  const [newName, setNewName] = useState('');
  const [newPass, setNewPass] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [msg, setMsg] = useState(null);

  const load = () => api.getAdminSubjects().then((d) => setSubjects(d.subjects)).catch(() => {});

  useEffect(() => { load(); }, []);

  const notify = (text, type = 'info') => {
    setMsg({ text, type });
    setTimeout(() => setMsg(null), 3000);
  };

  const addSub = async () => {
    if (!newName || !newPass) return notify('Fill both fields', 'warn');
    try {
      await api.addSubject(newName, newPass);
      notify(`Added ${newName}!`, 'success');
      setNewName('');
      setNewPass('');
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const removeSub = async (name) => {
    if (!window.confirm(`Delete "${name}" and its cloud data?`)) return;
    try {
      await api.deleteSubject(name);
      notify(`Deleted ${name}`, 'success');
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const syncDrive = async () => {
    setSyncing(true);
    try {
      const res = await api.triggerDriveSync();
      notify(
        res.success
          ? `Synced! Downloaded: ${res.downloaded}, Skipped: ${res.skipped}`
          : `Failed: ${res.error}`,
        res.success ? 'success' : 'error'
      );
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface">
      <div className="flex items-center justify-between px-8 py-5 border-b border-white/[0.06] bg-white/[0.02]">
        <h1 className="text-xl font-display font-bold text-white pl-14 flex items-center gap-2">
          <Shield className="w-5 h-5 text-danger" /> Admin Panel
        </h1>
        <Button variant="ghost" size="sm" onClick={onLogout}>
          <LogOut className="w-4 h-4" /> Logout
        </Button>
      </div>

      {msg && (
        <div className={`mx-8 mt-4 ml-20 px-4 py-2.5 rounded-xl border text-sm font-body
          ${msg.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : ''}
          ${msg.type === 'error' ? 'bg-danger/10 border-danger/20 text-danger' : ''}
          ${msg.type === 'warn' ? 'bg-warning/10 border-warning/20 text-warning' : ''}
          ${msg.type === 'info' ? 'bg-accent/10 border-accent/20 text-accent' : ''}
        `}>
          {msg.text}
        </div>
      )}

      <div className="max-w-4xl mx-auto px-6 py-8 pl-20 space-y-6">
        {/* Add Subject */}
        <Card className="p-5">
          <h3 className="font-display font-semibold text-white text-sm mb-4">Add New Subject</h3>
          <div className="flex gap-3 items-end">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Subject Name"
              className="flex-1 px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08]
                         text-white text-sm focus:outline-none focus:border-accent/40"
            />
            <input
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="Password"
              className="w-40 px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08]
                         text-white text-sm focus:outline-none focus:border-accent/40"
            />
            <Button onClick={addSub} size="md">
              <Plus className="w-4 h-4" /> Add
            </Button>
          </div>
        </Card>

        {/* Drive Sync */}
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display font-semibold text-white text-sm">Google Drive Sync</h3>
              <p className="text-xs text-white/30 font-mono mt-1">
                Folder: {'{DRIVE_FOLDER_NAME}'} → student_faces/
              </p>
            </div>
            <Button onClick={syncDrive} variant="secondary" disabled={syncing}>
              {syncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CloudDownload className="w-4 h-4" />}
              {syncing ? 'Syncing...' : 'Sync Photos'}
            </Button>
          </div>
        </Card>

        {/* Existing Subjects */}
        <Card>
          <CardHeader className="border-b border-white/[0.06]">
            <CardTitle className="text-base">Existing Subjects</CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-2">
            {Object.entries(subjects).length === 0 ? (
              <p className="text-center text-white/30 py-6 font-body">No subjects configured.</p>
            ) : (
              Object.entries(subjects).map(([name, pass]) => (
                <div
                  key={name}
                  className="flex items-center justify-between px-4 py-3 rounded-xl bg-white/[0.02]
                             border border-white/[0.04] hover:bg-white/[0.04] transition-colors"
                >
                  <div>
                    <span className="font-display font-medium text-white">{name}</span>
                    <span className="ml-3 text-xs font-mono text-white/25">pass: {pass}</span>
                  </div>
                  <button
                    onClick={() => removeSub(name)}
                    className="p-2 rounded-lg text-danger/60 hover:text-danger hover:bg-danger/10 transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function AdminPanel() {
  const [authed, setAuthed] = useState(false);
  const navigate = useNavigate();

  if (!authed) return <AdminLogin onAuth={setAuthed} />;
  return <AdminDashboard onLogout={() => { setAuthed(false); navigate('/admin'); }} />;
}
