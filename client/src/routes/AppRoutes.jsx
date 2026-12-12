import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

import Home from '../pages/Home/Home';
import Login from '../pages/Auth/Login';
import Register from '../pages/Auth/Register';
import QuizListing from '../pages/Quizzes/QuizListing';
import QuizDetails from '../pages/Quizzes/QuizDetails';
import TakeQuiz from '../pages/Quizzes/TakeQuiz';
import CreateQuiz from '../pages/CreateQuiz/CreateQuiz';
import EditQuiz from '../pages/CreateQuiz/EditQuiz';
import AIQuizGenerator from '../pages/AIGenerator/AIQuizGenerator';
import QuizResult from '../pages/Results/QuizResult';
import Dashboard from '../pages/Dashboard/Dashboard';
import Profile from '../pages/Profile/Profile';
import AdminPanel from '../pages/Admin/AdminPanel';
import SupportFAQ from '../pages/Static/SupportFAQ';
import LegalPages from '../pages/Static/LegalPages';

import ProtectedRoute from '../components/common/ProtectedRoute';

export const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/quizzes" element={<QuizListing />} />
      <Route path="/quizzes/:id" element={<QuizDetails />} />
      <Route
        path="/take-quiz/:id"
        element={
          <ProtectedRoute message="Please login to attend the quiz">
            <TakeQuiz />
          </ProtectedRoute>
        }
      />
      <Route
        path="/create-quiz"
        element={
          <ProtectedRoute
            allowedRoles={['teacher', 'admin']}
            message="Please login as a Teacher or Admin to create quizzes"
          >
            <CreateQuiz />
          </ProtectedRoute>
        }
      />
      <Route
        path="/ai-quiz-generator"
        element={
          <ProtectedRoute
            allowedRoles={['teacher', 'admin']}
            message="Please login as a Teacher or Admin to use the AI Quiz Generator"
          >
            <AIQuizGenerator />
          </ProtectedRoute>
        }
      />
      <Route
        path="/edit-quiz/:id"
        element={
          <ProtectedRoute
            allowedRoles={['teacher', 'admin']}
            message="Please login as a Teacher or Admin to edit quizzes"
          >
            <EditQuiz />
          </ProtectedRoute>
        }
      />
      <Route path="/results/:id" element={<QuizResult />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute
            allowedRoles={['admin']}
            message="Administrator login required to access the Admin Panel"
          >
            <AdminPanel />
          </ProtectedRoute>
        }
      />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/privacy" element={<LegalPages type="privacy" />} />
      <Route path="/terms" element={<LegalPages type="terms" />} />
      <Route path="/support" element={<SupportFAQ />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
