import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  GraduationCap,
  BarChart3,
  Scan,
  ChevronRight,
  Cpu,
  Shield,
} from 'lucide-react';
import { SplineScene } from '@/components/ui/splite';
import { Spotlight, SpotlightCard, AceternitySpotlight } from '@/components/ui/Spotlight';

/* ─── Navigation Card Data ─────────────────────────────────── */

const navCards = [
  {
    path: '/teacher',
    icon: GraduationCap,
    title: 'Teacher Portal',
    desc: 'Live camera scanning, real-time face recognition, and one-click attendance recording to Google Sheets.',
    accent: 'from-cyan-500/20 to-blue-600/20',
    iconColor: 'text-cyan-400',
    borderHover: 'hover:border-cyan-500/25',
  },
  {
    path: '/student',
    icon: BarChart3,
    title: 'Student Stats',
    desc: 'Browse attendance records by subject, view individual percentages, and track performance trends.',
    accent: 'from-emerald-500/20 to-teal-600/20',
    iconColor: 'text-emerald-400',
    borderHover: 'hover:border-emerald-500/25',
  },
  {
    path: '/admin',
    icon: Shield,
    title: 'Admin Panel',
    desc: 'Manage subjects, configure passwords, and sync student photos from Google Drive.',
    accent: 'from-orange-500/20 to-amber-600/20',
    iconColor: 'text-orange-400',
    borderHover: 'hover:border-orange-500/25',
  },
];

/* ─── Stagger Helpers ──────────────────────────────────────── */

const stagger = {
  container: {
    animate: { transition: { staggerChildren: 0.12, delayChildren: 0.2 } },
  },
  item: {
    initial: { opacity: 0, y: 28 },
    animate: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] },
    },
  },
};

/* ═══════════════════════════════════════════════════════════════
   HOME PAGE
   ═══════════════════════════════════════════════════════════════ */

export default function Home() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-surface noise-overlay relative overflow-hidden">
      {/* ── Ambient Gradient Meshes ────────────────────── */}
      <div className="hero-mesh hero-mesh--cyan" />
      <div className="hero-mesh hero-mesh--purple" />
      <div className="hero-mesh hero-mesh--blue" />

      {/* ── Hero Section ───────────────────────────────── */}
      <Spotlight
        className="relative flex flex-col items-center justify-center min-h-screen px-6 lg:px-10"
        size={1000}
        color="rgba(0, 229, 255, 0.05)"
      >
        <motion.div
          variants={stagger.container}
          initial="initial"
          animate="animate"
          className="w-full max-w-7xl mx-auto grid lg:grid-cols-[1.15fr_1fr] gap-6 xl:gap-10 items-center"
        >
          {/* ─── Left Column — Text ────────────────────── */}
          <div className="space-y-7 text-center lg:text-left">
            {/* Badge */}
            <motion.div
              variants={stagger.item}
              className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full
                         bg-white/[0.04] border border-white/[0.07] backdrop-blur-sm"
            >
              <Cpu className="w-3.5 h-3.5 text-accent" />
              <span className="text-[11px] font-mono text-white/45 tracking-[0.15em] uppercase">
                AI-Powered Attendance System
              </span>
            </motion.div>

            {/* ── Main Heading — Institutional Scale ──── */}
            <motion.h1
              variants={stagger.item}
              className="font-display font-extrabold leading-[1.02] tracking-tight"
            >
              <span className="block text-5xl sm:text-6xl lg:text-7xl text-white">
                Anjuman Islam
              </span>
              <span className="block text-5xl sm:text-6xl lg:text-7xl mt-1 bg-gradient-to-r from-accent via-cyan-300 to-blue-400 bg-clip-text text-transparent pb-2">
                Abdul Razzaq Kalsekar
              </span>
              <span className="block text-5xl sm:text-6xl lg:text-7xl text-white/90">
                Polytechnic
              </span>
            </motion.h1>

            {/* Sub-heading */}
            <motion.p
              variants={stagger.item}
              className="text-lg sm:text-xl text-white/35 font-body max-w-lg mx-auto lg:mx-0 leading-relaxed"
            >
              VisionMark automates attendance with real-time facial
              recognition — fast, accurate, and completely frictionless.
            </motion.p>

            {/* CTA Buttons */}
            <motion.div
              variants={stagger.item}
              className="flex flex-wrap gap-4 justify-center lg:justify-start pt-2"
            >
              <button
                onClick={() => navigate('/teacher')}
                className="group flex items-center gap-2.5 px-8 py-4 rounded-xl
                           bg-accent text-surface font-display font-semibold text-sm
                           shadow-[0_0_40px_rgba(0,229,255,0.3)]
                           hover:shadow-[0_0_60px_rgba(0,229,255,0.45)]
                           transition-all duration-300 hover:brightness-110
                           active:scale-[0.97]"
              >
                <Scan className="w-[18px] h-[18px] transition-transform duration-300 group-hover:rotate-[15deg]" />
                Start Scanning
                <ChevronRight className="w-4 h-4 opacity-50 -ml-0.5 transition-transform duration-300 group-hover:translate-x-0.5" />
              </button>

              <button
                onClick={() => navigate('/student')}
                className="flex items-center gap-2.5 px-8 py-4 rounded-xl
                           bg-white/[0.05] text-white/60 font-display font-medium text-sm
                           border border-white/[0.08] hover:bg-white/[0.08] hover:text-white/90
                           transition-all duration-200 active:scale-[0.97]"
              >
                <BarChart3 className="w-[18px] h-[18px]" />
                View Reports
              </button>
            </motion.div>
          </div>

          {/* ─── Right Column — 3D Spline Robot ────────── */}
          <motion.div
            initial={{ opacity: 0, scale: 0.88, x: 40 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            transition={{
              delay: 0.4,
              duration: 1.1,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="relative flex items-center justify-center"
          >
            {/* Aceternity SVG Spotlight beam on the robot */}
            <AceternitySpotlight
              className="-top-40 left-0 md:left-32 md:-top-20"
              fill="white"
            />

            {/* Layered glow behind the robot */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-96 h-96 rounded-full bg-accent/[0.035] blur-[100px] animate-glow-pulse" />
            </div>

            {/* 21st.dev SplineScene — correct robot URL */}
            <div className="w-full h-[600px] relative z-10">
              <SplineScene
                scene="https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode"
                className="w-full h-full"
              />
            </div>
          </motion.div>
        </motion.div>

        {/* ── Navigation Cards (3-column, CLICKABLE) ───── */}
        <motion.div
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-7xl mx-auto grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-6 lg:mt-2"
        >
          {navCards.map((card) => {
            const Icon = card.icon;
            return (
              <SpotlightCard
                key={card.path}
                className={`cursor-pointer p-8 ${card.borderHover}`}
                onClick={() => navigate(card.path)}
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`shrink-0 p-3.5 rounded-xl bg-gradient-to-br ${card.accent} ring-1 ring-white/[0.06]`}
                  >
                    <Icon className={`w-7 h-7 ${card.iconColor}`} />
                  </div>
                  <div className="space-y-2 min-w-0">
                    <h3 className="font-display font-bold text-white text-lg group-hover:text-accent transition-colors duration-200">
                      {card.title}
                    </h3>
                    <p className="text-[15px] text-white/40 font-body leading-relaxed">
                      {card.desc}
                    </p>
                  </div>
                </div>

                {/* Hover arrow */}
                <div className="flex justify-end mt-5">
                  <ChevronRight className="w-5 h-5 text-white/10 group-hover:text-accent/50 transition-all duration-300 group-hover:translate-x-1" />
                </div>
              </SpotlightCard>
            );
          })}
        </motion.div>

        {/* Bottom gradient fade */}
        <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-surface to-transparent pointer-events-none" />
      </Spotlight>
    </div>
  );
}