import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageContainer from '../../components/layout/PageContainer';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Loader from '../../components/common/Loader';
import { useAuth } from '../../hooks/useAuth';
import authService from '../../services/authService';
import quizService from '../../services/quizService';
import {
  User,
  Mail,
  GraduationCap,
  Briefcase,
  BookOpen,
  Award,
  Building2,
  Save,
  CheckCircle,
  AlertCircle,
  ShieldCheck,
  Target,
} from 'lucide-react';

export const Profile = () => {
  const navigate = useNavigate();
  const { user, role, isAdmin, isStudent, canManageQuizzes, updateProfile } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');

  // Student-only fields
  const [studentForm, setStudentForm] = useState({
    gradeOrBatch: user?.studentProfile?.gradeOrBatch || '',
    rollNumber: user?.studentProfile?.rollNumber || '',
    institution: user?.studentProfile?.institution || '',
    preferredSubjects: user?.studentProfile?.preferredSubjects || '',
    learningGoals: user?.studentProfile?.learningGoals || '',
  });

  // Teacher/Admin-only fields
  const [teacherForm, setTeacherForm] = useState({
    department: user?.teacherProfile?.department || '',
    subjectExpertise: user?.teacherProfile?.subjectExpertise || '',
    qualification: user?.teacherProfile?.qualification || '',
    experienceYears: user?.teacherProfile?.experienceYears ?? 0,
    institution: user?.teacherProfile?.institution || '',
  });

  const [stats, setStats] = useState({
    attemptsCount: 0,
    avgScore: 0,
    authoredCount: 0,
  });

  const hydrateFromUser = (profileData) => {
    setName(profileData?.name || '');
    setBio(profileData?.bio || '');
    setStudentForm({
      gradeOrBatch: profileData?.studentProfile?.gradeOrBatch || '',
      rollNumber: profileData?.studentProfile?.rollNumber || '',
      institution: profileData?.studentProfile?.institution || '',
      preferredSubjects: profileData?.studentProfile?.preferredSubjects || '',
      learningGoals: profileData?.studentProfile?.learningGoals || '',
    });
    setTeacherForm({
      department: profileData?.teacherProfile?.department || '',
      subjectExpertise: profileData?.teacherProfile?.subjectExpertise || '',
      qualification: profileData?.teacherProfile?.qualification || '',
      experienceYears: profileData?.teacherProfile?.experienceYears ?? 0,
      institution: profileData?.teacherProfile?.institution || '',
    });
  };

  useEffect(() => {
    let active = true;

    if (!user || user.isGuest) {
      setLoading(false);
      return () => {
        active = false;
      };
    }

    Promise.all([
      authService.getProfile().catch(() => user),
      quizService.getMyResults().catch(() => []),
      canManageQuizzes ? quizService.getQuizzes().catch(() => []) : Promise.resolve([]),
    ])
      .then(([freshUser, results, quizzes]) => {
        if (!active) return;
        hydrateFromUser(freshUser);

        const attempts = Array.isArray(results) ? results : [];
        const avg =
          attempts.length > 0
            ? Math.round(
                attempts.reduce((sum, item) => sum + (item.percentage || 0), 0) / attempts.length
              )
            : 0;

        const authored = (quizzes || []).filter(
          (q) =>
            (q.createdBy && String(q.createdBy) === String(freshUser?._id)) ||
            (freshUser?.name && q.creatorName === freshUser.name)
        ).length;

        setStats({
          attemptsCount: attempts.length,
          avgScore: avg,
          authoredCount: authored,
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!name.trim()) {
      setError('Full name is required.');
      return;
    }

    setSaving(true);
    try {
      const payload = isStudent
        ? {
            name: name.trim(),
            bio: bio.trim(),
            studentProfile: studentForm,
          }
        : {
            name: name.trim(),
            bio: bio.trim(),
            teacherProfile: {
              ...teacherForm,
              experienceYears: Number(teacherForm.experienceYears) || 0,
            },
          };

      const updated = await updateProfile(payload);
      hydrateFromUser(updated);
      setSuccessMsg('Profile updated successfully.');
    } catch (err) {
      setError(err.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <Loader fullScreen message="Loading your profile..." />;
  }

  if (user?.isGuest) {
    return (
      <PageContainer maxWidth="720px" className="qm-dashboard-page">
        <section className="dash-section-box" style={{ textAlign: 'center', padding: '40px 28px' }}>
          <GraduationCap size={40} style={{ margin: '0 auto 12px', color: '#2563eb' }} />
          <h1 style={{ fontSize: '1.6rem', marginBottom: '8px' }}>Guest Profile Mode</h1>
          <p style={{ color: 'var(--text-secondary, #64748b)', marginBottom: '20px' }}>
            You are exploring as a temporary Guest Learner. Create a Student or Teacher account to save
            your role-specific profile and academic details.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <Button variant="primary" onClick={() => navigate('/register')}>
              Create Student / Teacher Account
            </Button>
            <Button variant="outline" onClick={() => navigate('/login')}>
              Sign In
            </Button>
          </div>
        </section>
      </PageContainer>
    );
  }

  const initials = (name || user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const roleTitle = isAdmin ? 'Admin Profile' : isStudent ? 'Student Profile' : 'Teacher Profile';

  return (
    <PageContainer maxWidth="1040px" className="qm-dashboard-page">
      {/* Identity Banner */}
      <div className="qm-dash-banner qm-dash-banner-learning" style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px', flexWrap: 'wrap' }}>
          <div
            style={{
              width: '72px',
              height: '72px',
              borderRadius: '18px',
              background: isAdmin
                ? 'linear-gradient(135deg, #ef4444, #b91c1c)'
                : isStudent
                ? 'linear-gradient(135deg, #10b981, #047857)'
                : 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.5rem',
              fontWeight: 800,
              flexShrink: 0,
            }}
          >
            {initials}
          </div>

          <div className="dash-greeting">
            <div className="dash-welcome-tag">
              {isAdmin ? <ShieldCheck size={16} /> : isStudent ? <GraduationCap size={16} /> : <Briefcase size={16} />}
              <span>{roleTitle}</span>
            </div>
            <h1 className="dash-title" style={{ marginBottom: '4px' }}>
              {name || user?.name}
            </h1>
            <p className="dash-subtitle" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Mail size={14} /> {user?.email} • Role: <strong style={{ textTransform: 'capitalize' }}>{role}</strong>
            </p>
          </div>
        </div>

        <div className="dash-banner-actions">
          <Button variant="outline" onClick={() => navigate('/dashboard')}>
            Back to Dashboard
          </Button>
          {canManageQuizzes && (
            <Button variant="primary" onClick={() => navigate('/create-quiz')}>
              + Create Quiz
            </Button>
          )}
        </div>
      </div>

      {/* Role-Specific Snapshot */}
      <div className="qm-dash-stats-grid" style={{ marginBottom: '24px' }}>
        {isStudent ? (
          <>
            <div className="dash-stat-card card-quizzes">
              <div className="stat-card-data">
                <span className="stat-card-value">{stats.attemptsCount}</span>
                <span className="stat-card-label">Quizzes Attempted</span>
              </div>
            </div>
            <div className="dash-stat-card card-score">
              <div className="stat-card-data">
                <span className="stat-card-value">{stats.avgScore}%</span>
                <span className="stat-card-label">Average Accuracy</span>
              </div>
            </div>
            <div className="dash-stat-card card-created">
              <div className="stat-card-data">
                <span className="stat-card-value" style={{ fontSize: '1.15rem' }}>
                  {studentForm.rollNumber || 'Not Set'}
                </span>
                <span className="stat-card-label">Student Roll ID</span>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="dash-stat-card card-created">
              <div className="stat-card-data">
                <span className="stat-card-value">{stats.authoredCount}</span>
                <span className="stat-card-label">Quizzes Authored</span>
              </div>
            </div>
            <div className="dash-stat-card card-score">
              <div className="stat-card-data">
                <span className="stat-card-value">{teacherForm.experienceYears || 0} yrs</span>
                <span className="stat-card-label">Teaching Experience</span>
              </div>
            </div>
            <div className="dash-stat-card card-quizzes">
              <div className="stat-card-data">
                <span className="stat-card-value" style={{ fontSize: '1.1rem' }}>
                  {teacherForm.department || 'Not Set'}
                </span>
                <span className="stat-card-label">Department</span>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Editable Role-Specific Profile Form */}
      <section className="dash-section-box">
        <div className="dash-section-header">
          <div className="section-title-wrap">
            <h2 className="dash-section-title">
              {isStudent ? 'Student Academic Details' : 'Teacher Faculty Details'}
            </h2>
            <span className="section-subtitle-tag">
              {isStudent
                ? 'Customize your student identity, batch, and learning goals'
                : 'Customize your department, subject expertise, and academic credentials'}
            </span>
          </div>
        </div>

        {error && (
          <div className="qm-form-error-banner" style={{ marginBottom: '16px' }}>
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="qm-form-info-banner" style={{ marginBottom: '16px' }}>
            <CheckCircle size={18} />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '16px' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '16px',
            }}
          >
            <Input
              label="Full Name"
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              icon={<User size={18} />}
              required
            />

            <Input
              label="Email Address (Read-only)"
              id="profile-email"
              value={user?.email || ''}
              disabled
              icon={<Mail size={18} />}
            />
          </div>

          {isStudent ? (
            <>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '16px',
                }}
              >
                <Input
                  label="Grade / Batch / Class"
                  id="student-batch"
                  placeholder="e.g. B.Tech CSE - Semester 6"
                  value={studentForm.gradeOrBatch}
                  onChange={(e) =>
                    setStudentForm((prev) => ({ ...prev, gradeOrBatch: e.target.value }))
                  }
                  icon={<GraduationCap size={18} />}
                />

                <Input
                  label="Student / Roll Number"
                  id="student-roll"
                  placeholder="e.g. STU-2026-101"
                  value={studentForm.rollNumber}
                  onChange={(e) =>
                    setStudentForm((prev) => ({ ...prev, rollNumber: e.target.value }))
                  }
                  icon={<Award size={18} />}
                />

                <Input
                  label="School / College / Institution"
                  id="student-institution"
                  placeholder="e.g. QuizMaker Institute"
                  value={studentForm.institution}
                  onChange={(e) =>
                    setStudentForm((prev) => ({ ...prev, institution: e.target.value }))
                  }
                  icon={<Building2 size={18} />}
                />
              </div>

              <Input
                label="Preferred Subjects"
                id="student-subjects"
                placeholder="e.g. JavaScript, DBMS, Computer Networks"
                value={studentForm.preferredSubjects}
                onChange={(e) =>
                  setStudentForm((prev) => ({ ...prev, preferredSubjects: e.target.value }))
                }
                icon={<BookOpen size={18} />}
              />

              <Input
                label="Learning Goals"
                id="student-goals"
                placeholder="e.g. Master algorithms and prepare for semester exams"
                value={studentForm.learningGoals}
                onChange={(e) =>
                  setStudentForm((prev) => ({ ...prev, learningGoals: e.target.value }))
                }
                icon={<Target size={18} />}
              />
            </>
          ) : (
            <>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '16px',
                }}
              >
                <Input
                  label="Department"
                  id="teacher-department"
                  placeholder="e.g. Computer Science & Engineering"
                  value={teacherForm.department}
                  onChange={(e) =>
                    setTeacherForm((prev) => ({ ...prev, department: e.target.value }))
                  }
                  icon={<Briefcase size={18} />}
                />

                <Input
                  label="Academic Qualification"
                  id="teacher-qualification"
                  placeholder="e.g. M.Tech / Ph.D."
                  value={teacherForm.qualification}
                  onChange={(e) =>
                    setTeacherForm((prev) => ({ ...prev, qualification: e.target.value }))
                  }
                  icon={<Award size={18} />}
                />

                <Input
                  label="Years of Teaching Experience"
                  id="teacher-experience"
                  type="number"
                  min={0}
                  value={teacherForm.experienceYears}
                  onChange={(e) =>
                    setTeacherForm((prev) => ({ ...prev, experienceYears: e.target.value }))
                  }
                />
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: '16px',
                }}
              >
                <Input
                  label="Institution / Organization"
                  id="teacher-institution"
                  placeholder="e.g. QuizMaker Academy"
                  value={teacherForm.institution}
                  onChange={(e) =>
                    setTeacherForm((prev) => ({ ...prev, institution: e.target.value }))
                  }
                  icon={<Building2 size={18} />}
                />

                <Input
                  label="Subject Expertise"
                  id="teacher-expertise"
                  placeholder="e.g. JavaScript, DBMS, Networks"
                  value={teacherForm.subjectExpertise}
                  onChange={(e) =>
                    setTeacherForm((prev) => ({ ...prev, subjectExpertise: e.target.value }))
                  }
                  icon={<BookOpen size={18} />}
                />
              </div>
            </>
          )}

          <Input
            as="textarea"
            label="Short Bio"
            id="profile-bio"
            rows={3}
            placeholder="Tell learners or instructors a bit about yourself..."
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={saving}
              icon={<Save size={16} />}
            >
              Save Profile Changes
            </Button>
          </div>
        </form>
      </section>
    </PageContainer>
  );
};

export default Profile;
