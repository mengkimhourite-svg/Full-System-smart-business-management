import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react';
import { login as apiLogin, logout as apiLogout, me as apiMe } from '../services/authApi.js';
import { updateProfile as apiUpdateProfile, changePassword as apiChangePassword, uploadAvatar as apiUploadAvatar, removeAvatar as apiRemoveAvatar } from '../services/userApi.js';
import { config } from '../config.js';

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = localStorage.getItem('sbs_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function readStoredToken() {
  try {
    const raw = localStorage.getItem(config.tokenStorageKey);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function permissionSlugs(user) {
  const perms = user?.role?.permissions;
  if (!Array.isArray(perms)) return [];
  return perms.map((p) => (typeof p === 'string' ? p : p.slug)).filter(Boolean);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [loading, setLoading] = useState(true);

  const persistUser = useCallback((u) => {
    setUser(u);
    try {
      localStorage.setItem('sbs_user', JSON.stringify(u));
    } catch {
      /* ignore storage failures */
    }
  }, []);

  const clearUser = useCallback(() => {
    setUser(null);
    try {
      localStorage.removeItem('sbs_user');
      localStorage.removeItem(config.tokenStorageKey);
    } catch {
      /* ignore storage failures */
    }
  }, []);

  const login = useCallback(
    async ({ email, password, remember = false }) => {
      const { token, user: loggedInUser } = await apiLogin({ email, password, remember });
      persistUser(loggedInUser);
      return loggedInUser;
    },
    [persistUser]
  );

  const logout = useCallback(async () => {
    try {
      await apiLogout();
    } catch {
      /* ignore — session is cleared regardless */
    }
    clearUser();
  }, [clearUser]);

  // Re-fetch the current user from the backend. The backend remains the
  // single source of truth; localStorage only provides a fast initial paint.
  const refreshUser = useCallback(async () => {
    if (!readStoredToken()) {
      clearUser();
      return null;
    }
    try {
      const fresh = await apiMe();
      if (!fresh) {
        clearUser();
        return null;
      }
      persistUser(fresh);
      return fresh;
    } catch {
      clearUser();
      return null;
    }
  }, [persistUser, clearUser]);

  // On startup, validate any persisted token against the backend instead of
  // trusting localStorage alone to determine authentication.
  useEffect(() => {
    let active = true;

    if (!readStoredToken()) {
      clearUser();
      setLoading(false);
      return;
    }

    apiMe()
      .then((u) => {
        if (!active) return;
        if (u) persistUser(u);
        else clearUser();
      })
      .catch(() => {
        if (!active) return;
        clearUser();
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [persistUser, clearUser]);

  const hasRole = useCallback(
    (...slugs) => {
      if (!user?.role?.slug) return false;
      return slugs.includes(user.role.slug);
    },
    [user]
  );

  const hasPermission = useCallback(
    (...slugs) => {
      const owned = permissionSlugs(user);
      return slugs.some((s) => owned.includes(s));
    },
    [user]
  );

  const updateProfile = useCallback(
    async (payload) => {
      const response = await apiUpdateProfile(payload);
      // Backend returns { success, data: { user } }; apiRequest unwraps to { user }
      const updatedUser = response?.data?.user ?? response?.user ?? response;
      persistUser(updatedUser);
      return updatedUser;
    },
    [persistUser]
  );

  const changePassword = useCallback(
    async (payload) => {
      return await apiChangePassword(payload);
    },
    []
  );

  const uploadAvatar = useCallback(
    async (file) => {
      const result = await apiUploadAvatar(file);
      // Backend returns { data: { avatar, user } }; apiRequest unwraps to { avatar, user }
      const updatedUser = result?.data?.user ?? result?.user ?? null;
      if (updatedUser) {
        persistUser(updatedUser);
      } else if (result?.data?.avatar || result?.avatar) {
        persistUser({ ...user, avatar: result.data?.avatar ?? result.avatar });
      }
      return result;
    },
    [user, persistUser]
  );

  const removeAvatar = useCallback(
    async () => {
      const result = await apiRemoveAvatar();
      // Backend returns { data: { user } }; apiRequest unwraps to { user }
      const updatedUser = result?.data?.user ?? result?.user ?? null;
      if (updatedUser) {
        persistUser(updatedUser);
      } else {
        persistUser({ ...user, avatar: null });
      }
    },
    [user, persistUser]
  );

  const value = {
    user,
    loading,
    isAuthenticated: !!user,
    login,
    logout,
    refreshUser,
    updateProfile,
    changePassword,
    uploadAvatar,
    removeAvatar,
    hasRole,
    hasPermission,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
