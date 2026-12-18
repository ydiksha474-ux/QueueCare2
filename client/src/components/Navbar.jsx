import { Activity, LogOut, UserCheck } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="brand">
          <Activity size={22} />
          <span>QueueCare</span>
          <span className="badge badge-success">
            <span className="pulse-dot" /> Live
          </span>
        </NavLink>

        <nav className="nav-links">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Live Board
          </NavLink>

          {user && (
            <NavLink
              to="/patient"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Book / My Token
            </NavLink>
          )}

          {(user?.role === 'staff' || user?.role === 'admin') && (
            <NavLink
              to="/staff"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Staff Desk
            </NavLink>
          )}

          {user?.role === 'admin' && (
            <NavLink
              to="/admin"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Admin Analytics
            </NavLink>
          )}
        </nav>

        <div className="nav-user">
          {user ? (
            <>
              <span className="badge badge-primary">
                <UserCheck size={14} />
                {user.name} ({user.role})
              </span>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
                <LogOut size={14} /> Logout
              </button>
            </>
          ) : (
            <NavLink to="/auth" className="btn btn-primary btn-sm">
              Sign In / Demo
            </NavLink>
          )}
        </div>
      </div>
    </header>
  );
}
