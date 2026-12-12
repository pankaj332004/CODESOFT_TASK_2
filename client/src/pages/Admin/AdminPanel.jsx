import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageContainer from '../../components/layout/PageContainer';
import Button from '../../components/common/Button';
import Loader from '../../components/common/Loader';
import GradebookModal from '../../components/results/GradebookModal';
import { useAuth } from '../../hooks/useAuth';
import adminService from '../../services/adminService';
import quizService from '../../services/quizService';
import {
  ShieldCheck,
  Users,
  BookOpen,
  CheckCircle,
  Trash2,
  Edit,
  Trophy,
  Eye,
  Database,
  RefreshCw,
} from 'lucide-react';

export const AdminPanel = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('users');
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [gradebookQuiz, setGradebookQuiz] = useState(null);

  const loadAdminData = async () => {
    setLoading(true);
    setError('');
    try {
      const [overviewData, usersData, quizzesData] = await Promise.all([
        adminService.getOverview(),
        adminService.getUsers(),
        adminService.getQuizzes(),
      ]);
      setOverview(overviewData);
      setUsers(usersData || []);
      setQuizzes(quizzesData || []);
    } catch (err) {
      setError(err.message || 'Failed to load admin console data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleRoleChange = async (targetUserId, newRole) => {
    try {
      const updated = await adminService.updateUserRole(targetUserId, newRole);
      setUsers((prev) =>
        prev.map((u) => (String(u._id) === String(targetUserId) ? { ...u, role: updated.role } : u))
      );
      const updatedOverview = await adminService.getOverview();
      setOverview(updatedOverview);
    } catch (err) {
      alert(err.message || 'Could not update role');
    }
  };

  const handleDeleteUser = async (targetUserId, targetName) => {
    if (!window.confirm(`Delete user "${targetName}"? This cannot be undone.`)) return;
    try {
      await adminService.deleteUser(targetUserId);
      setUsers((prev) => prev.filter((u) => String(u._id) !== String(targetUserId)));
      const updatedOverview = await adminService.getOverview();
      setOverview(updatedOverview);
    } catch (err) {
      alert(err.message || 'Could not delete user');
    }
  };

  const handleDeleteQuiz = async (quizId, quizTitle) => {
    if (!window.confirm(`Permanently delete quiz "${quizTitle}"?`)) return;
    try {
      await quizService.deleteQuiz(quizId);
      setQuizzes((prev) => prev.filter((q) => String(q._id) !== String(quizId)));
      const updatedOverview = await adminService.getOverview();
      setOverview(updatedOverview);
    } catch (err) {
      alert(err.message || 'Could not delete quiz');
    }
  };

  if (loading) return <Loader fullScreen message="Loading Admin Control Panel..." />;

  const stats = overview?.stats || {
    totalUsers: 0,
    roleCounts: { student: 0, teacher: 0, admin: 0 },
    totalQuizzes: 0,
    totalAttempts: 0,
    databaseMode: 'Unknown',
  };

  const recentSubmissions = overview?.recentSubmissions || [];

  return (
    <PageContainer maxWidth="1220px" className="qm-dashboard-page">
      <div className="qm-dash-banner qm-dash-banner-learning">
        <div className="dash-greeting">
          <div className="dash-welcome-tag">
            <ShieldCheck size={16} />
            <span>Administrator Console</span>
          </div>
          <h1 className="dash-title">Platform Admin Panel</h1>
          <p className="dash-subtitle">
            Manage user roles (Student, Teacher, Admin), moderate all quizzes, and review submissions.
          </p>
        </div>

        <div className="dash-banner-actions">
          <Button
            variant="outline"
            onClick={loadAdminData}
            icon={<RefreshCw size={16} />}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            onClick={() => navigate('/create-quiz')}
          >
            + New Quiz
          </Button>
        </div>
      </div>

      {error && (
        <div className="qm-form-error-banner" style={{ marginBottom: '20px' }}>
          <span>{error}</span>
        </div>
      )}

      {/* Summary Cards */}
      <div className="qm-dash-stats-grid" style={{ marginBottom: '24px' }}>
        <div className="dash-stat-card card-quizzes">
          <div className="stat-card-top">
            <div className="stat-card-icon icon-trophy">
              <Users size={24} />
            </div>
            <span className="stat-card-trend">
              {stats.roleCounts?.student || 0}S • {stats.roleCounts?.teacher || 0}T • {stats.roleCounts?.admin || 0}A
            </span>
          </div>
          <div className="stat-card-data">
            <span className="stat-card-value">{stats.totalUsers}</span>
            <span className="stat-card-label">Registered Users</span>
          </div>
        </div>

        <div className="dash-stat-card card-score">
          <div className="stat-card-top">
            <div className="stat-card-icon icon-accuracy">
              <BookOpen size={24} />
            </div>
            <span className="stat-card-trend">Public & Private</span>
          </div>
          <div className="stat-card-data">
            <span className="stat-card-value">{stats.totalQuizzes}</span>
            <span className="stat-card-label">Total Quizzes</span>
          </div>
        </div>

        <div className="dash-stat-card card-created">
          <div className="stat-card-top">
            <div className="stat-card-icon icon-created">
              <CheckCircle size={24} />
            </div>
            <span className="stat-card-trend" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Database size={12} /> {stats.databaseMode}
            </span>
          </div>
          <div className="stat-card-data">
            <span className="stat-card-value">{stats.totalAttempts}</span>
            <span className="stat-card-label">Quiz Submissions</span>
          </div>
        </div>
      </div>

      {/* Tab Switcher */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <Button
          variant={activeTab === 'users' ? 'primary' : 'outline'}
          size="sm"
          onClick={() => setActiveTab('users')}
          icon={<Users size={15} />}
        >
          Users & Roles ({users.length})
        </Button>
        <Button
          variant={activeTab === 'quizzes' ? 'primary' : 'outline'}
          size="sm"
          onClick={() => setActiveTab('quizzes')}
          icon={<BookOpen size={15} />}
        >
          All Quizzes ({quizzes.length})
        </Button>
        <Button
          variant={activeTab === 'submissions' ? 'primary' : 'outline'}
          size="sm"
          onClick={() => setActiveTab('submissions')}
          icon={<Trophy size={15} />}
        >
          Recent Submissions ({recentSubmissions.length})
        </Button>
      </div>

      {/* Users Management Tab */}
      {activeTab === 'users' && (
        <section className="dash-section-box">
          <div className="dash-section-header">
            <div className="section-title-wrap">
              <h2 className="dash-section-title">User & Role Directory</h2>
              <span className="section-subtitle-tag">Promote or change permissions for students and teachers</span>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-light, #e2e8f0)' }}>
                  <th style={{ padding: '12px 10px' }}>Name</th>
                  <th style={{ padding: '12px 10px' }}>Email</th>
                  <th style={{ padding: '12px 10px' }}>Role</th>
                  <th style={{ padding: '12px 10px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSelf = user && String(u._id) === String(user._id);
                  return (
                    <tr
                      key={u._id}
                      style={{ borderBottom: '1px solid var(--border-light, #f1f5f9)' }}
                    >
                      <td style={{ padding: '12px 10px', fontWeight: 600 }}>
                        {u.name} {isSelf && <span style={{ fontSize: '12px', color: '#2563eb' }}>(You)</span>}
                      </td>
                      <td style={{ padding: '12px 10px', color: 'var(--text-secondary, #64748b)' }}>{u.email}</td>
                      <td style={{ padding: '12px 10px' }}>
                        <select
                          value={u.role || 'student'}
                          disabled={isSelf}
                          onChange={(e) => handleRoleChange(u._id, e.target.value)}
                          style={{
                            padding: '6px 10px',
                            borderRadius: '8px',
                            border: '1px solid var(--border-medium, #cbd5e1)',
                            background: 'var(--bg-card, #ffffff)',
                            fontWeight: 600,
                            cursor: isSelf ? 'not-allowed' : 'pointer',
                          }}
                        >
                          <option value="student">student</option>
                          <option value="teacher">teacher</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td style={{ padding: '12px 10px', textAlign: 'right' }}>
                        <button
                          type="button"
                          className="trash-icon-btn"
                          disabled={isSelf}
                          onClick={() => handleDeleteUser(u._id, u.name)}
                          title={isSelf ? 'Cannot delete active admin' : 'Delete user'}
                          style={{ opacity: isSelf ? 0.35 : 1, cursor: isSelf ? 'not-allowed' : 'pointer' }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Quizzes Moderation Tab */}
      {activeTab === 'quizzes' && (
        <section className="dash-section-box">
          <div className="dash-section-header">
            <div className="section-title-wrap">
              <h2 className="dash-section-title">All Platform Quizzes</h2>
              <span className="section-subtitle-tag">Admins can inspect gradebooks, edit, or delete any quiz</span>
            </div>
          </div>

          <div className="dash-created-list">
            {quizzes.map((q) => (
              <div key={q._id} className="dash-created-item">
                <div className="created-item-info">
                  <div className="created-quiz-title-row">
                    <h3 className="created-quiz-title">{q.title}</h3>
                    <span className="dash-priv-badge">
                      {q.isPublic ? 'Public' : `Private (${q.assignedCount} assigned)`}
                    </span>
                  </div>
                  <p className="created-quiz-meta">
                    {q.questionCount} questions • {q.category} • {q.difficulty} • By {q.creatorName}
                  </p>
                </div>

                <div className="created-item-actions">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => navigate(`/quizzes/${q._id}`)}
                    icon={<Eye size={14} />}
                  >
                    View
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setGradebookQuiz(q)}
                    icon={<Trophy size={14} />}
                  >
                    Gradebook
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/edit-quiz/${q._id}`)}
                    icon={<Edit size={14} />}
                  >
                    Edit
                  </Button>
                  <button
                    type="button"
                    className="trash-icon-btn"
                    onClick={() => handleDeleteQuiz(q._id, q.title)}
                    title="Delete Quiz"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recent Submissions Tab */}
      {activeTab === 'submissions' && (
        <section className="dash-section-box">
          <div className="dash-section-header">
            <div className="section-title-wrap">
              <h2 className="dash-section-title">Recent Platform Submissions</h2>
              <span className="section-subtitle-tag">Latest exam and practice attempts across all learners</span>
            </div>
          </div>

          {recentSubmissions.length === 0 ? (
            <p style={{ color: 'var(--text-secondary, #64748b)', padding: '12px 0' }}>
              No quiz attempts recorded yet in this session.
            </p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                <thead>
                  <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-light, #e2e8f0)' }}>
                    <th style={{ padding: '12px 10px' }}>Student</th>
                    <th style={{ padding: '12px 10px' }}>Quiz</th>
                    <th style={{ padding: '12px 10px' }}>Mode</th>
                    <th style={{ padding: '12px 10px' }}>Score</th>
                    <th style={{ padding: '12px 10px' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentSubmissions.map((sub) => (
                    <tr key={sub._id} style={{ borderBottom: '1px solid var(--border-light, #f1f5f9)' }}>
                      <td style={{ padding: '12px 10px', fontWeight: 600 }}>{sub.userName}</td>
                      <td style={{ padding: '12px 10px' }}>{sub.quizTitle}</td>
                      <td style={{ padding: '12px 10px', textTransform: 'capitalize' }}>{sub.mode}</td>
                      <td style={{ padding: '12px 10px', fontWeight: 600 }}>
                        {sub.score}/{sub.totalQuestions} ({sub.percentage}%)
                      </td>
                      <td style={{ padding: '12px 10px' }}>
                        {sub.isExpired ? 'Window Expired' : sub.submissionReason}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {gradebookQuiz && (
        <GradebookModal
          isOpen={Boolean(gradebookQuiz)}
          onClose={() => setGradebookQuiz(null)}
          quizId={gradebookQuiz._id}
          quizTitle={gradebookQuiz.title}
        />
      )}
    </PageContainer>
  );
};

export default AdminPanel;
