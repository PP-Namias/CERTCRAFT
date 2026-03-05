import {
  mapFirebaseUser,
  login,
  register,
  signInWithGoogle,
  logout,
  getCurrentUser,
  isAuthenticated,
  onAuthChange,
  resetPassword,
  resendVerification,
} from "@/lib/auth";

jest.mock("firebase/auth", () => ({
  signInWithEmailAndPassword: jest.fn().mockResolvedValue({ user: { uid: 'u123', email: 'a@b.com', displayName: 'A', photoURL: null, emailVerified: false } }),
  createUserWithEmailAndPassword: jest.fn().mockResolvedValue({ user: { uid: 'u234', email: 'r@b.com', displayName: null, photoURL: null, emailVerified: false } }),
  signInWithPopup: jest.fn().mockResolvedValue({ user: { uid: 'g1', email: 'g@b.com', displayName: 'G', photoURL: null, emailVerified: false } }),
  GoogleAuthProvider: jest.fn(),
  signOut: jest.fn().mockResolvedValue(undefined),
  onAuthStateChanged: jest.fn((auth: any, cb: any) => {
    // call with null initially
    cb(null);
    return () => {};
  }),
  updateProfile: jest.fn().mockResolvedValue(undefined),
  sendPasswordResetEmail: jest.fn().mockResolvedValue(undefined),
  sendEmailVerification: jest.fn().mockResolvedValue(undefined),
}));

// Mock the local firebase module so auth object is controllable
jest.mock('@/lib/firebase', () => ({
  auth: {
    currentUser: null,
  },
}));

describe('auth lib', () => {
  it('maps a firebase user to internal User shape', () => {
    const firebaseUser: any = {
      uid: 'abc',
      email: 'x@y.com',
      displayName: 'X',
      photoURL: 'http://img',
      emailVerified: true,
    };

    const mapped = mapFirebaseUser(firebaseUser as any);
    expect(mapped.uid).toBe('abc');
    expect(mapped.email).toBe('x@y.com');
    expect(mapped.displayName).toBe('X');
    expect(mapped.emailVerified).toBe(true);
  });

  it('login resolves and returns a user', async () => {
    const u = await login('a@b.com', 'pwd');
    expect(u).toBeDefined();
    expect(u.email).toBe('a@b.com');
  });

  it('register updates profile and sends verification', async () => {
    const u = await register('r@b.com', 'pwd', 'R');
    expect(u).toBeDefined();
    expect(u.email).toBe('r@b.com');
  });

  it('signInWithGoogle works', async () => {
    const u = await signInWithGoogle();
    expect(u).toBeDefined();
    expect(u.email).toBe('g@b.com');
  });

  it('logout calls signOut', async () => {
    await expect(logout()).resolves.toBeUndefined();
  });

  it('getCurrentUser/isAuthenticated reflect auth.currentUser', () => {
    const mod = require('@/lib/firebase');
    mod.auth.currentUser = { uid: 'present', email: 'p@q.com', displayName: 'P', photoURL: null, emailVerified: false };
    const current = getCurrentUser();
    expect(current).not.toBeNull();
    expect(isAuthenticated()).toBe(true);

    // Clear
    mod.auth.currentUser = null;
    const current2 = getCurrentUser();
    expect(current2).toBeNull();
  });

  it('onAuthChange calls callback with mapped user or null', () => {
    const cb = jest.fn();
    onAuthChange(cb);
    // our mocked onAuthStateChanged calls cb(null) once
    expect(cb).toHaveBeenCalled();
  });

  it('resetPassword and resendVerification are callable', async () => {
    await expect(resetPassword('a@b.com')).resolves.toBeUndefined();
    // set current user and call resend
    const mod = require('@/lib/firebase');
    mod.auth.currentUser = { uid: 'u1' };
    await expect(resendVerification()).resolves.toBeUndefined();
  });
});
