import { HashRouter, Link, NavLink, Route, Routes } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import JobBoard from './pages/JobBoard';
import HowItWorks from './pages/HowItWorks';

export default function App() {
  return (
    <HashRouter>
      <header>
        <Link className="brand" to="/">ServiceForge</Link>
        <nav>
          <NavLink to="/">Dashboard</NavLink>
          <NavLink to="/job-board">Job board</NavLink>
          <NavLink to="/how-it-works">How it works</NavLink>
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/job-board" element={<JobBoard />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
        </Routes>
      </main>
    </HashRouter>
  );
}
