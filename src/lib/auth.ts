// src/lib/auth.ts
// Firebase authentication system

import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
  updateProfile,
  sendPasswordResetEmail,
  sendEmailVerification,
} from "firebase/auth";
import { auth } from "./firebase";

export interface User {
  uid: string;
  email: string;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: boolean;
}

// Convert Firebase User to our User interface
export const mapFirebaseUser = (firebaseUser: FirebaseUser): User => {
  return {
    uid: firebaseUser.uid,
    email: firebaseUser.email || "",
    displayName: firebaseUser.displayName,
    photoURL: firebaseUser.photoURL,
    emailVerified: firebaseUser.emailVerified,
  };
};

// Sign in with email and password
export const login = async (
  email: string,
  password: string
): Promise<User> => {
  if (!auth) throw new Error("Firebase auth not initialized");
  const userCredential = await signInWithEmailAndPassword(
    auth,
    email,
    password
  );
  return mapFirebaseUser(userCredential.user);
};

// Register new user
export const register = async (
  email: string,
  password: string,
  displayName: string
): Promise<User> => {
  if (!auth) throw new Error("Firebase auth not initialized");
  const userCredential = await createUserWithEmailAndPassword(
    auth,
    email,
    password
  );

  // Update display name
  await updateProfile(userCredential.user, { displayName });

  // Send email verification
  await sendEmailVerification(userCredential.user);

  return mapFirebaseUser(userCredential.user);
};

// Sign in with Google
export const signInWithGoogle = async (): Promise<User> => {
  if (!auth) throw new Error("Firebase auth not initialized");
  const provider = new GoogleAuthProvider();
  const userCredential = await signInWithPopup(auth, provider);
  return mapFirebaseUser(userCredential.user);
};

// Logout
export const logout = async (): Promise<void> => {
  if (!auth) throw new Error("Firebase auth not initialized");
  await signOut(auth);
};

// Get current user
export const getCurrentUser = (): User | null => {
  if (typeof window === "undefined" || !auth) return null;
  
  const firebaseUser = auth.currentUser;
  if (firebaseUser) {
    return mapFirebaseUser(firebaseUser);
  }
  return null;
};

// Check if user is authenticated
export const isAuthenticated = (): boolean => {
  return auth?.currentUser !== null;
};

// Auth state observer
export const onAuthChange = (callback: (user: User | null) => void) => {
  if (!auth) return () => {};
  return onAuthStateChanged(auth, (firebaseUser) => {
    if (firebaseUser) {
      callback(mapFirebaseUser(firebaseUser));
    } else {
      callback(null);
    }
  });
};

// Send password reset email
export const resetPassword = async (email: string): Promise<void> => {
  if (!auth) throw new Error("Firebase auth not initialized");
  await sendPasswordResetEmail(auth, email);
};

// Resend verification email
export const resendVerification = async (): Promise<void> => {
  if (!auth) throw new Error("Firebase auth not initialized");
  const user = auth.currentUser;
  if (user) {
    await sendEmailVerification(user);
  }
};
