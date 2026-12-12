import apiClient from './api';

export const adminService = {
  async getOverview() {
    return await apiClient('/admin/overview');
  },

  async getUsers() {
    return await apiClient('/admin/users');
  },

  async updateUserRole(userId, role) {
    return await apiClient(`/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
  },

  async deleteUser(userId) {
    return await apiClient(`/admin/users/${userId}`, {
      method: 'DELETE',
    });
  },

  async getQuizzes() {
    return await apiClient('/admin/quizzes');
  },
};

export default adminService;
