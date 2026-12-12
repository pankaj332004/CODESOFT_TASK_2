import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { QuizLogo } from '../../assets/icons/CategoryIcons';
import Button from '../common/Button';
import ThemeToggle from '../common/ThemeToggle';
import { LogOut, User as UserIcon, ShieldCheck } from 'lucide-react';

export const Navbar = () => {
  const { user, role, isAdmin, canManageQuizzes, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const roleBadgeLabel =
    role === 'admin' ? 'Admin' : role === 'teacher' ? 'Teacher' : 'Student';

  return (
    <header className="qm-navbar-header">
      <div className="qm-navbar-container">
        {/* Brand Logo */}
        <NavLink to="/" className="qm-brand-link">
          <QuizLogo size={32} />
        </NavLink>

        {/* Center Navigation Links */}
        <nav className="qm-nav-menu">
          <NavLink
            to="/"
            className={({ isActive }) =>
              `qm-nav-link ${isActive ? 'active' : ''}`
            }
          >
            Home
          </NavLink>
          <NavLink
            to="/quizzes"
            className={({ isActive }) =>
              `qm-nav-link ${isActive ? 'active' : ''}`
            }
          >
            Quizzes
          </NavLink>
          {(!isAuthenticated || canManageQuizzes) && (
            <>
              <NavLink
                to="/create-quiz"
                className={({ isActive }) =>
                  `qm-nav-link ${isActive ? 'active' : ''}`
                }
              >
                Create Quiz
              </NavLink>
              <NavLink
                to="/ai-quiz-generator"
                className={({ isActive }) =>
                  `qm-nav-link qm-nav-ai-link ${isActive ? 'active' : ''}`
                }
              >
                <span className="ai-nav-badge">✨ AI Generator</span>
              </NavLink>
            </>
          )}
          {isAuthenticated && (
            <NavLink
              to="/profile"
              className={({ isActive }) =>
                `qm-nav-link ${isActive ? 'active' : ''}`
              }
            >
              Profile
            </NavLink>
          )}
          {isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `qm-nav-link ${isActive ? 'active' : ''}`
              }
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <ShieldCheck size={15} />
                Admin Panel
              </span>
            </NavLink>
          )}
        </nav>

        {/* Actions: Theme Toggle & Auth Buttons */}
        <div className="qm-nav-actions">
          <ThemeToggle />
          {isAuthenticated ? (
            <div className="qm-user-menu">
              <NavLink to="/dashboard" className="qm-user-profile-badge">
                <div className="user-avatar-circle">
                  <UserIcon size={16} />
                </div>
                <span className="user-badge-name">{user?.name || 'My Dashboard'}</span>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '2px 7px',
                    borderRadius: '999px',
                    background:
                      role === 'admin'
                        ? 'rgba(220, 38, 38, 0.14)'
                        : role === 'teacher'
                        ? 'rgba(37, 99, 235, 0.14)'
                        : 'rgba(16, 185, 129, 0.14)',
                    color:
                      role === 'admin'
                        ? '#dc2626'
                        : role === 'teacher'
                        ? '#2563eb'
                        : '#059669',
                  }}
                >
                  {roleBadgeLabel}
                </span>
              </NavLink>

              <button
                onClick={async () => {
                  await logout();
                  navigate('/');
                }}
                className="qm-logout-btn"
                title="Logout"
              >
                <LogOut size={16} />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <div className="qm-auth-btns">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/login')}
                className="nav-login-btn"
              >
                Login
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate('/register')}
                className="nav-signup-btn"
              >
                Sign Up
              </Button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
