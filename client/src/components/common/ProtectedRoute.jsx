import React from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Loader from '../common/Loader';
import Button from '../common/Button';
import PageContainer from '../layout/PageContainer';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

/**
 * Route guard component that enforces authentication and optional role-based authorization.
 */
export const ProtectedRoute = ({
  children,
  allowedRoles = null,
  message = 'Please login to continue',
}) => {
  const { user, role, isAuthenticated, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (loading) {
    return <Loader fullScreen message="Checking authorization..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location, message }} replace />;
  }

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    const currentRole = user?.isGuest ? 'student' : role || 'student';
    if (!allowedRoles.includes(currentRole)) {
      return (
        <PageContainer maxWidth="640px">
          <div
            style={{
              margin: '60px auto',
              padding: '36px 28px',
              borderRadius: '16px',
              background: 'var(--bg-card, #ffffff)',
              border: '1px solid var(--border-light, #e2e8f0)',
              textAlign: 'center',
              boxShadow: '0 10px 30px rgba(15, 23, 42, 0.06)',
            }}
          >
            <div
              style={{
                width: '56px',
                height: '56px',
                margin: '0 auto 16px',
                borderRadius: '14px',
                background: 'rgba(239, 68, 68, 0.12)',
                color: '#dc2626',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ShieldAlert size={28} />
            </div>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '8px' }}>Access Restricted</h2>
            <p style={{ color: 'var(--text-secondary, #64748b)', marginBottom: '20px', lineHeight: 1.6 }}>
              Your current account role is <strong>{currentRole}</strong>. This page requires{' '}
              <strong>{allowedRoles.join(' or ')}</strong> permissions.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <Button
                variant="primary"
                onClick={() => navigate('/dashboard')}
                icon={<ArrowLeft size={16} />}
              >
                Back to Dashboard
              </Button>
              <Button variant="outline" onClick={() => navigate('/quizzes')}>
                Explore Quizzes
              </Button>
            </div>
          </div>
        </PageContainer>
      );
    }
  }

  return children;
};

export default ProtectedRoute;
