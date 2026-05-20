import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AuthState {
  token: string | null;
  role: string | null;
  username: string | null;
  isAdmin: () => boolean;
  login: (token: string, role: string, username: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      role: null,
      username: null,

      isAdmin: () => get().role === 'Admin',

      login: (token, role, username) => set({ token, role, username }),

      logout: () => set({ token: null, role: null, username: null }),
    }),
    {
      name: 'pgas-auth', // localStorage key
    }
  )
);
