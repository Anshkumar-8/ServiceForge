import { Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { DashboardPage } from './dashboard/DashboardPage';
import { HowItWorksPage } from './how-it-works/HowItWorksPage';
import { JobBoardPage } from './job-board/JobBoardPage';

export function AppShell() {
  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <svg className="brand-mark" viewBox="0 0 48 48" role="img" aria-label="ServiceForge logo">
            <rect width="48" height="48" rx="12" fill="#f28c28" />
            <path d="M13 31c0-6 4-9 9-9h3l-4-5h6l6 7-6 7h-6l3-4h-3c-3 0-4 1-4 4z" fill="#0b1f36" />
            <circle cx="35" cy="14" r="3" fill="#0b1f36" />
          </svg>
          <div className="brand-text">
            <h1>ServiceForge</h1>
            <p>Field service management: schedule technicians, reserve parts</p>
          </div>
          <nav className="topnav" aria-label="Main">
            <NavLink to="/" end>Dashboard</NavLink>
            <NavLink to="/job-board">Job Board</NavLink>
            <NavLink to="/how-it-works">How it works</NavLink>
          </nav>
          <div className="stack" aria-label="Technology">
            <span>Java 21 · Spring Boot 3</span>
            <span>React</span>
            <span>MCP dispatcher</span>
          </div>
        </div>
      </header>

      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/job-board" element={<JobBoardPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
