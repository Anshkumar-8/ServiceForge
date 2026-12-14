import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import './styles.css';

// T-25 scaffold only: the AppShell and the routes arrive in T-27.
createRoot(document.getElementById('root')!).render(
  <HashRouter>
    <div>ServiceForge</div>
  </HashRouter>
);
