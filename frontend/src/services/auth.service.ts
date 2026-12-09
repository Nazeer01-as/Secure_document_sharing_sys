import { api, setCsrfToken } from './api';
import { User } from '../types';

export const authService = {
  async getMe(): Promise<User> {
    const res = await api.get<{ user: User; csrfToken: string }>('/api/auth/me');
    setCsrfToken(res.data.csrfToken);
    return res.data.user;
  },

  async login(email: string, password: string): Promise<User> {
    const res = await api.post<{ user: User; csrfToken: string }>('/api/auth/login', {
      email,
      password,
    });
    setCsrfToken(res.data.csrfToken);
    return res.data.user;
  },

  async register(name: string, email: string, password: string): Promise<User> {
    const res = await api.post<{ user: User; csrfToken: string }>('/api/auth/register', {
      name,
      email,
      password,
    });
    setCsrfToken(res.data.csrfToken);
    return res.data.user;
  },

  async logout(): Promise<void> {
    await api.post('/api/auth/logout');
  },

  async updateProfile(name: string): Promise<User> {
    const res = await api.patch<{ user: User }>('/api/auth/profile', { name });
    return res.data.user;
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<string> {
    const res = await api.post<{ message: string }>('/api/auth/change-password', {
      currentPassword,
      newPassword,
    });
    return res.data.message;
  },
};
