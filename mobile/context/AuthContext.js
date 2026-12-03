import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setUnauthorizedHandler } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ isLoading: true, token: null, user: null });

  useEffect(() => {
    (async () => {
      try {
        const [token, rawUser] = await Promise.all([AsyncStorage.getItem('token'), AsyncStorage.getItem('user')]);
        let user = null;
        try {
          user = rawUser ? JSON.parse(rawUser) : null;
        } catch {
          user = null;
        }
        setState({ isLoading: false, token: token && user ? token : null, user: token ? user : null });
      } catch (e) {
        console.error('Failed to restore token', e);
        setState({ isLoading: false, token: null, user: null });
      }
    })();
  }, []);

  const signIn = useCallback(async (token, user) => {
    await AsyncStorage.multiSet([['token', token], ['user', JSON.stringify(user)]]);
    setState({ isLoading: false, token, user });
  }, []);

  const signOut = useCallback(async () => {
    await AsyncStorage.multiRemove(['token', 'user']);
    setState({ isLoading: false, token: null, user: null });
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(signOut);
  }, [signOut]);

  return (
    <AuthContext.Provider value={{ ...state, isSignedIn: !!state.token, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
