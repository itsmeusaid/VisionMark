import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Home, GraduationCap, BarChart3, Menu, X, Shield } from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { path: '/', label: 'Home', icon: Home },
  { path: '/teacher', label: 'Teacher Portal', icon: GraduationCap },
  { path: '/student', label: 'Student Stats', icon: BarChart3 },
  { path: '/admin', label: 'Admin Panel', icon: Shield },
];

export default function SideNav() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleNavigate = (path) => {
    navigate(path);
    setOpen(false);
  };

  return (
    <>
      {/* Hamburger Toggle */}
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          'fixed top-6 left-6 z-[60] p-3 rounded-xl',
          'bg-white/[0.04] backdrop-blur-xl border border-white/[0.08]',
          'hover:bg-white/[0.08] transition-all duration-300',
          'shadow-[0_4px_24px_rgba(0,0,0,0.3)]',
          open && 'bg-white/[0.08]'
        )}
      >
        {open ? (
          <X className="w-5 h-5 text-white/80" />
        ) : (
          <Menu className="w-5 h-5 text-white/80" />
        )}
      </button>

      {/* Backdrop */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[50] bg-black/40 backdrop-blur-sm"
          />
        )}
      </AnimatePresence>

      {/* Side Panel */}
      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ x: -320, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -320, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className={cn(
              'fixed top-0 left-0 z-[55] h-full w-[280px]',
              'bg-white/[0.03] backdrop-blur-[40px] backdrop-saturate-[160%]',
              'border-r border-white/[0.06]',
              'shadow-[4px_0_40px_rgba(0,0,0,0.5)]',
              'flex flex-col'
            )}
          >
            {/* Brand */}
            <div className="px-7 pt-24 pb-8 border-b border-white/[0.06]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                  <div className="w-3 h-3 rounded-full bg-accent animate-glow-pulse" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-white text-lg tracking-tight">
                    VisionMark
                  </h2>
                  <p className="text-[11px] text-white/30 font-mono tracking-wider uppercase">
                    AI Attendance
                  </p>
                </div>
              </div>
            </div>

            {/* Nav Links */}
            <div className="flex-1 px-4 py-6 space-y-1">
              {navItems.map((item, i) => {
                const isActive = location.pathname === item.path;
                const Icon = item.icon;
                return (
                  <motion.button
                    key={item.path}
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: i * 0.08 }}
                    onClick={() => handleNavigate(item.path)}
                    className={cn(
                      'w-full flex items-center gap-3.5 px-4 py-3 rounded-xl',
                      'text-sm font-display font-medium transition-all duration-200',
                      isActive
                        ? 'bg-accent/10 text-accent border border-accent/20 shadow-[0_0_20px_rgba(0,229,255,0.08)]'
                        : 'text-white/50 hover:text-white/80 hover:bg-white/[0.04]'
                    )}
                  >
                    <Icon className={cn('w-[18px] h-[18px]', isActive && 'drop-shadow-[0_0_8px_rgba(0,229,255,0.5)]')} />
                    {item.label}
                    {isActive && (
                      <div className="ml-auto w-1.5 h-1.5 rounded-full bg-accent shadow-[0_0_8px_rgba(0,229,255,0.6)]" />
                    )}
                  </motion.button>
                );
              })}
            </div>

            {/* Footer */}
            <div className="px-7 py-5 border-t border-white/[0.06]">
              <p className="text-[10px] text-white/20 font-mono tracking-wider">
                v2.0 — React + FastAPI
              </p>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  );
}
