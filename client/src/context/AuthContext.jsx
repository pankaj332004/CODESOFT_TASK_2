import React, { createContext, useState, useEffect } from 'react';
import authService from '../services/authService';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => authService.getStoredUser());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Verify cookie-backed session on initial load for non-guest users
    if (user && !user.isGuest) {
      authService
        .getProfile()
        .then((userData) => setUser(userData))
        .catch(() => {
          authService.logout();
          setUser(null);
        });
    }
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const data = await authService.login({ email, password });
      setUser({
        _id: data._id,
        name: data.name,
        email: data.email,
        role: data.role || 'student',
      });
      return data;
    } finally {
      setLoading(false);
    }
  };

  const register = async (name, email, password, role = 'student') => {
    setLoading(true);
    try {
      const data = await authService.register({ name, email, password, role });
      setUser({
        _id: data._id,
        name: data.name,
        email: data.email,
        role: data.role || 'student',
      });
      return data;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
  };

  const guestLogin = () => {
    const guestUser = {
      _id: `guest_${Date.now()}`,
      name: 'Guest Explorer',
      email: 'guest@quizmaker.com',
      role: 'student',
      isGuest: true,
    };
    setUser(guestUser);
    return guestUser;
  };

  const role = user?.role || (user ? 'student' : null);
  const isAdmin = role === 'admin';
  const isTeacher = role === 'teacher';
  const isStudent = role === 'student';
  const canManageQuizzes = isTeacher || isAdmin;

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isAdmin,
        isTeacher,
        isStudent,
        canManageQuizzes,
        isAuthenticated: !!user,
        loading,
        login,
        register,
        logout,
        guestLogin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
