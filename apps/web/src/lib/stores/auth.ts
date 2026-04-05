// Auth store - global state for user and token
import { writable } from 'svelte/store';
import type { User } from '@taskboard/core';

export interface AuthState {
  user: User;
  token: string;
}

function createAuthStore() {
  const { subscribe, set } = writable<AuthState | null>(null);

  return {
    subscribe,
    set,
    login: (state: AuthState) => {
      localStorage.setItem('token', state.token);
      set(state);
    },
    logout: () => {
      localStorage.removeItem('token');
      set(null);
    },
  };
}

export const auth = createAuthStore();
