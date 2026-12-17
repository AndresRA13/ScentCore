import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState('vendedor');
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        const emailLower = (currentUser.email || '').toLowerCase();
        let resolvedRole;

        try {
          const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
          if (userDoc.exists()) {
            resolvedRole = userDoc.data().role || 'vendedor';
          } else {
            resolvedRole = emailLower.includes('admin') ? 'admin' : 'vendedor';
          }
        } catch (err) {
          console.error('Error obteniendo rol:', err);
          resolvedRole = 'vendedor';
        }

        if (
          emailLower.includes('admin') ||
          emailLower.includes('vendedor') ||
          emailLower.includes('saron') ||
          emailLower.includes('scentcore')
        ) {
          if (resolvedRole === 'users') resolvedRole = 'admin';
        }

        const adminFlag =
          resolvedRole === 'admin' ||
          emailLower.includes('admin') ||
          emailLower.includes('saron') ||
          emailLower.includes('scentcore');

        setUserRole(adminFlag ? 'admin' : resolvedRole);
        setIsAdmin(adminFlag);
      } else {
        setUser(null);
        setUserRole('vendedor');
        setIsAdmin(false);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (email, password) => {
    try {
      const res = await signInWithEmailAndPassword(auth, email, password);
      return { success: true, user: res.user };
    } catch (err) {
      console.error('Login error:', err);
      return {
        success: false,
        error: 'Credenciales incorrectas o usuario no existe.',
      };
    }
  };

  const register = async (email, password) => {
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await setDoc(doc(db, 'users', cred.user.uid), {
        email: cred.user.email,
        role: 'users',
        createdAt: new Date().toISOString(),
      });
      return { success: true, user: cred.user };
    } catch (err) {
      console.error('Register error:', err);
      return { success: false, error: err.message };
    }
  };

  const resetPassword = async (email) => {
    try {
      await sendPasswordResetEmail(auth, email);
      return { success: true };
    } catch (err) {
      console.error('Reset password error:', err);
      return { success: false, error: err.message };
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      return { success: true };
    } catch (err) {
      console.error('Logout error:', err);
      return { success: false, error: err.message };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userRole,
        isAdmin,
        loading,
        login,
        register,
        resetPassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
