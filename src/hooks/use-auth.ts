// src/hooks/use-auth.ts
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  login as authLogin,
  logout as authLogout,
  register as authRegister,
  signInWithGoogle as googleSignIn,
  onAuthChange,
  resetPassword as authResetPassword,
  resendVerification as authResendVerification,
  User,
} from "@/lib/auth";
import { createUserProfile } from "@/lib/firestore";

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // Subscribe to auth state changes
    const unsubscribe = onAuthChange((user) => {
      setUser(user);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const userData = await authLogin(email, password);
      setUser(userData);
      return true;
    } catch (error: any) {
      console.error("Login error:", error);
      return false;
    }
  };

  const register = async (
    email: string,
    password: string,
    displayName: string
  ): Promise<boolean> => {
    try {
      const userData = await authRegister(email, password, displayName);
      setUser(userData);
      
      // Create Firestore user profile
      try {
        await createUserProfile({
          uid: userData.uid,
          email: userData.email,
          displayName: userData.displayName,
          photoURL: userData.photoURL,
        });
        console.log("✓ User profile created in Firestore");
      } catch (firestoreError) {
        console.error("Warning: Failed to create Firestore profile:", firestoreError);
        // Don't fail registration if Firestore fails
      }
      
      return true;
    } catch (error: any) {
      console.error("Registration error:", error);
      return false;
    }
  };

  const signInWithGoogle = async (): Promise<boolean> => {
    try {
      const userData = await googleSignIn();
      setUser(userData);
      
      // Create/update Firestore user profile for Google OAuth users
      try {
        await createUserProfile({
          uid: userData.uid,
          email: userData.email,
          displayName: userData.displayName,
          photoURL: userData.photoURL,
        });
        console.log("✓ Google user profile synced to Firestore");
      } catch (firestoreError) {
        console.error("Warning: Failed to sync Firestore profile:", firestoreError);
        // Don't fail sign-in if Firestore fails
      }
      
      return true;
    } catch (error: any) {
      console.error("Google sign in error:", error);
      return false;
    }
  };

  const logout = async () => {
    try {
      await authLogout();
      setUser(null);
      router.push("/login");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const resetPassword = async (email: string): Promise<boolean> => {
    try {
      await authResetPassword(email);
      return true;
    } catch (error) {
      console.error("Password reset error:", error);
      return false;
    }
  };

  const resendVerification = async (): Promise<boolean> => {
    try {
      await authResendVerification();
      return true;
    } catch (error) {
      console.error("Resend verification error:", error);
      return false;
    }
  };

  return {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    register,
    signInWithGoogle,
    logout,
    resetPassword,
    resendVerification,
  };
};
