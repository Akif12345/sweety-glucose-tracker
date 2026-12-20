import { useAuth } from './AuthContext';
import AuthPage from './AuthPage';

export default function App() {
  const { user, loading, logout } = useAuth();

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

      <div className="card">
        <p>You are logged in. Readings and reports come next.</p>
      </div>
    </main>
  );
}