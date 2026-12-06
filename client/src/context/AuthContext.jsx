import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { authService, userService } from '../services/voyageServices';
import { safeStorage } from '../utils/storage';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const token = safeStorage.getItem('tripora_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await authService.getMe();
      setUser(res.user);
    } catch {
      safeStorage.removeItem('tripora_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (credentials) => {
    const res = await authService.login(credentials);
    safeStorage.setItem('tripora_token', res.token);
    setUser(res.user);
    return res.user;
  };

  const register = async (payload) => {
    const res = await authService.register(payload);
    safeStorage.setItem('tripora_token', res.token);
    setUser(res.user);
    return res.user;
  };

  const logout = () => {
    safeStorage.removeItem('tripora_token');
    setUser(null);
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
  };

  const toggleSaveDestination = async (destinationId) => {
    if (!user) throw new Error('Please sign in to save destinations.');
    const savedList = user.savedDestinations || [];
    const isSaved = savedList.some(
      (item) => (typeof item === 'string' ? item : item._id) === destinationId
    );
    const res = isSaved
      ? await userService.removeSavedDestination(destinationId)
      : await userService.saveDestination(destinationId);

    setUser((prev) => ({
      ...prev,
      savedDestinations: res.data,
    }));
    return { saved: !isSaved, message: res.message };
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        updateUser,
        refreshUser: loadUser,
        toggleSaveDestination,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
