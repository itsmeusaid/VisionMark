import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, Search, TrendingUp, TrendingDown, Minus, Users, PieChart, CheckCircle2 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import * as api from '@/lib/api';

export default function StudentStats() {
  const [subjects, setSubjects] = useState([]);
  const [selected, setSelected] = useState('');
  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.getSubjects().then((d) => setSubjects(d.subjects)).catch(() => {});
  }, []);

  const loadStats = async () => {
    if (!selected) return;
    setLoading(true);
    try {
      const res = await api.getAttendanceStats(selected);
      setStats(res.stats || []);
    } catch {
      setStats([]);
    } finally {
      setLoading(false);
    }
  };

  const avgPercentage =
    stats.length > 0
      ? (stats.reduce((s, r) => s + r.Percentage, 0) / stats.length).toFixed(1)
      : '—';

  const aboveThreshold = stats.filter((r) => r.Percentage >= 75).length;

  return (
    <div className="min-h-screen bg-surface relative">
      <div className="spotlight-mesh bg-gradient-to-br from-emerald-600/15 to-transparent top-[-200px] right-[-100px]" />

      <div className="max-w-5xl mx-auto px-6 py-16 pl-20 space-y-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-2"
        >
          <h1 className="text-3xl font-display font-bold text-white tracking-tight flex items-center gap-3">
            <BarChart3 className="w-8 h-8 text-emerald-400" />
            Student Report Card
          </h1>
          <p className="text-white/35 font-body">
            Select a subject to view attendance records and percentages.
          </p>
        </motion.div>

        {/* Subject Picker */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="p-5">
            <div className="flex flex-wrap items-end gap-4">
              <div className="flex-1 min-w-[200px] space-y-2">
                <label className="text-xs font-mono text-white/40 uppercase tracking-wider">
                  Subject
                </label>
                <select
                  value={selected}
                  onChange={(e) => setSelected(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.08]
                             text-white font-body text-sm focus:outline-none focus:border-accent/40
                             focus:ring-1 focus:ring-accent/20 transition-all"
                >
                  <option value="" className="bg-surface">Choose...</option>
                  {subjects.map((s) => (
                    <option key={s} value={s} className="bg-surface">{s}</option>
                  ))}
                </select>
              </div>
              <Button onClick={loadStats} disabled={!selected || loading}>
                <Search className="w-4 h-4" />
                {loading ? 'Loading...' : 'View Attendance'}
              </Button>
            </div>
          </Card>
        </motion.div>

        {/* Summary Cards */}
        {stats.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="grid grid-cols-3 gap-4"
          >
            {[
              {
                label: 'Students',
                value: stats.length,
                Icon: Users,
                iconClass: 'text-cyan-400',
              },
              {
                label: 'Class Average',
                value: `${avgPercentage}%`,
                Icon: PieChart,
                iconClass: 'text-accent',
              },
              {
                label: '75%+ Attendance',
                value: `${aboveThreshold}/${stats.length}`,
                Icon: CheckCircle2,
                iconClass: 'text-emerald-400',
              },
            ].map((card, i) => (
              <Card key={i} className="p-4 text-center">
                <card.Icon className={`w-6 h-6 mx-auto mb-2 ${card.iconClass}`} />
                <p className="text-2xl font-display font-bold text-white">{card.value}</p>
                <p className="text-xs font-mono text-white/30 mt-1">{card.label}</p>
              </Card>
            ))}
          </motion.div>
        )}

        {/* Data Table */}
        {stats.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card>
              <CardHeader className="border-b border-white/[0.06]">
                <CardTitle className="text-base">
                  Attendance Records — {selected}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/[0.06]">
                      <th className="text-left py-3 px-4 font-mono text-[11px] text-white/30 uppercase tracking-wider">
                        #
                      </th>
                      <th className="text-left py-3 px-4 font-mono text-[11px] text-white/30 uppercase tracking-wider">
                        Student Name
                      </th>
                      <th className="text-center py-3 px-4 font-mono text-[11px] text-white/30 uppercase tracking-wider">
                        Present
                      </th>
                      <th className="text-center py-3 px-4 font-mono text-[11px] text-white/30 uppercase tracking-wider">
                        Total Days
                      </th>
                      <th className="text-right py-3 px-4 font-mono text-[11px] text-white/30 uppercase tracking-wider">
                        Percentage
                      </th>
                      <th className="text-center py-3 px-4 font-mono text-[11px] text-white/30 uppercase tracking-wider">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.map((row, i) => {
                      const perc = row.Percentage;
                      const StatusIcon =
                        perc >= 75 ? TrendingUp : perc >= 50 ? Minus : TrendingDown;
                      const statusColor =
                        perc >= 75
                          ? 'text-emerald-400'
                          : perc >= 50
                          ? 'text-warning'
                          : 'text-danger';
                      return (
                        <tr
                          key={i}
                          className="border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors"
                        >
                          <td className="py-3 px-4 font-mono text-white/30 text-xs">{i + 1}</td>
                          <td className="py-3 px-4 font-body text-white/80">{row['Student Name']}</td>
                          <td className="py-3 px-4 text-center font-mono text-white/60">
                            {row['Total Present']}
                          </td>
                          <td className="py-3 px-4 text-center font-mono text-white/60">
                            {row['Total Days']}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <span className={`font-mono font-medium ${statusColor}`}>
                              {perc}%
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <StatusIcon className={`w-4 h-4 mx-auto ${statusColor}`} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  );
}