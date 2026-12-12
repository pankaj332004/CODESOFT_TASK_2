import apiClient from './api';
import { STORAGE_KEYS } from '../utils/constants';
import { createPkcePair } from '../utils/pkce';

const cacheUserProfile = (user) => {
  if (user && user._id) {
    localStorage.setItem(
      STORAGE_KEYS.USER_DATA,
      JSON.stringify({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role || 'student',
        avatar: user.avatar || '',
        bio: user.bio || '',
        ...(user.studentProfile ? { studentProfile: user.studentProfile } : {}),
        ...(user.teacherProfile ? { teacherProfile: user.teacherProfile } : {}),
      })
    );
  }
};

export const authService = {
  async login(credentials) {
    // PKCE Step 1: Generate verifier + S256 challenge and request single-use auth code
    const { codeVerifier, codeChallenge, codeChallengeMethod } = await createPkcePair();

    const grant = await apiClient('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        ...credentials,
        codeChallenge,
        codeChallengeMethod,
      }),
    });

    // PKCE Step 2: Exchange authorization code + codeVerifier for HttpOnly cookie session
    const user = await apiClient('/auth/pkce/token', {
      method: 'POST',
      body: JSON.stringify({
        code: grant.code,
        codeVerifier,
      }),
    });

    cacheUserProfile(user);
    return user;
  },

  async register(userInfo) {
    const data = await apiClient('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userInfo),
    });

    cacheUserProfile(data);
    return data;
  },

  async getProfile() {
    const data = await apiClient('/auth/profile');
    cacheUserProfile(data);
    return data;
  },

  async updateProfile(profileData) {
    const data = await apiClient('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
    cacheUserProfile(data);
    return data;
  },

  async getMe() {
    return await this.getProfile();
  },

  async refreshToken() {
    return await apiClient('/auth/refresh', { method: 'POST' });
  },

  async logout() {
    try {
      await apiClient('/auth/logout', { method: 'POST' });
    } catch {
      // Clear local user cache even if server logout call fails
    } finally {
      localStorage.removeItem(STORAGE_KEYS.USER_DATA);
    }
  },

  getStoredUser() {
    try {
      const u = localStorage.getItem(STORAGE_KEYS.USER_DATA);
      return u ? JSON.parse(u) : null;
    } catch {
      return null;
    }
  },
};

export default authService;
