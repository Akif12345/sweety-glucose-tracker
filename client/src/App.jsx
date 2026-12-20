import { useState } from 'react';
import { useAuth } from './AuthContext';
import AuthPage from './AuthPage';
import ReadingsPage from './ReadingsPage';
import ReportsPage from './ReportsPage';

export default function App() {
  const { user, loading, logout } = useAuth();
  const [view, setView] = useState('readings'); // 'readings' | 'reports'

  if (loading) return <p className="center-message">Loading...</p>;
  if (!user) return <AuthPage />;

  return (
    <main className="container">
      <header className="topbar">
        <h1 className="brand">Sweety</h1>
        <div className="topbar-right">
          <span>{user.name}</span>
          <button type="button" className="btn" onClick={logout}>
            Log out
          </button>
        </div>
      </header>

      <nav className="tabs" aria-label="Main">
        <button
          type="button"
          className={`tab${view === 'readings' ? ' active' : ''}`}
          aria-current={view === 'readings' ? 'page' : undefined}
          onClick={() => setView('readings')}
        >
          Readings
        </button>
        <button
          type="button"
          className={`tab${view === 'reports' ? ' active' : ''}`}
          aria-current={view === 'reports' ? 'page' : undefined}
          onClick={() => setView('reports')}
        >
          Reports
        </button>
      </nav>

      {view === 'readings' ? <ReadingsPage /> : <ReportsPage />}
    </main>
  );
}