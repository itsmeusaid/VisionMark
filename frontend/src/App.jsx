import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import SideNav from '@/components/SideNav';
import Home from '@/pages/Home';
import TeacherPortal from '@/pages/TeacherPortal';
import StudentStats from '@/pages/StudentStats';
import AdminPanel from '@/pages/AdminPanel';

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-surface text-white font-body">
        <SideNav />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/teacher" element={<TeacherPortal />} />
          <Route path="/student" element={<StudentStats />} />
          <Route path="/admin" element={<AdminPanel />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
