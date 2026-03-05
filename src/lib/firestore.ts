// src/lib/firestore.ts
/**
 * Firestore Helper Functions for CERTCRAFT
 * 
 * Provides type-safe Firestore operations for:
 * - User profiles
 * - Certificate templates
 * - Certificate metadata
 * - Email queue history (optional)
 * 
 * Note: Primary email queue uses SQLite/PostgreSQL (see src/lib/db.ts)
 */

import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  Timestamp,
  QueryDocumentSnapshot,
  Firestore,
} from 'firebase/firestore';
import app, { auth } from './firebase';
import type { CertificateTemplate, TextElement, ImageElement } from '@/types/certificates';

// Initialize Firestore - only on client side
let db: Firestore | undefined;
if (typeof window !== 'undefined' && app) {
  db = getFirestore(app);
}

// Helper function to ensure Firestore is initialized
function getDb(): Firestore {
  if (!db) {
    throw new Error('Firestore is not initialized. Make sure you are on the client side and Firebase is configured.');
  }
  return db;
}

// ==========================================
// TYPE DEFINITIONS
// ==========================================

export interface UserProfile {
  userId: string;
  email: string;
  displayName: string;
  photoURL?: string | null;
  createdAt: Date;
  updatedAt: Date;
  preferences: {
    defaultTemplate?: string;
    emailSignature?: string;
    notificationsEnabled: boolean;
  };
}

export interface FirestoreTemplate extends Omit<CertificateTemplate, 'id'> {
  userId: string;
  name: string;
  description?: string;
  isPublic: boolean;
  textElements: TextElement[];
  imageElements: ImageElement[];
  createdAt: Date;
  updatedAt: Date;
  usageCount: number;
}

export interface CertificateMetadata {
  certificateId: string;
  userId: string;
  templateId?: string;
  recipientName: string;
  recipientEmail: string;
  status: 'pending' | 'sent' | 'failed';
  customFields?: Record<string, string>;
  createdAt: Date;
  sentAt?: Date;
  errorMessage?: string;
}

// ==========================================
// USER PROFILE OPERATIONS
// ==========================================

/**
 * Create or update user profile in Firestore
 * Call this after successful Firebase authentication
 */
export async function createUserProfile(user: {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}): Promise<void> {
  if (!user.uid || !user.email) {
    throw new Error('User ID and email are required');
  }

  const userRef = doc(getDb(), 'users', user.uid);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) {
    // Create new profile
    await setDoc(userRef, {
      userId: user.uid,
      email: user.email,
      displayName: user.displayName || 'Anonymous User',
      photoURL: user.photoURL || null,
      createdAt: new Date(),
      updatedAt: new Date(),
      preferences: {
        notificationsEnabled: true,
      },
    });
  } else {
    // Update existing profile
    await updateDoc(userRef, {
      email: user.email,
      displayName: user.displayName || userSnap.data().displayName,
      photoURL: user.photoURL || userSnap.data().photoURL,
      updatedAt: new Date(),
    });
  }
}

/**
 * Get user profile from Firestore
 */
export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const userRef = doc(getDb(), 'users', userId);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) {
    return null;
  }

  const data = userSnap.data();
  return {
    userId: data.userId,
    email: data.email,
    displayName: data.displayName,
    photoURL: data.photoURL,
    createdAt: data.createdAt.toDate(),
    updatedAt: data.updatedAt.toDate(),
    preferences: data.preferences,
  };
}

/**
 * Update user preferences
 */
export async function updateUserPreferences(
  userId: string,
  preferences: Partial<UserProfile['preferences']>
): Promise<void> {
  const userRef = doc(getDb(), 'users', userId);
  await updateDoc(userRef, {
    preferences,
    updatedAt: new Date(),
  });
}

// ==========================================
// TEMPLATE OPERATIONS
// ==========================================

/**
 * Save certificate template to Firestore
 */
export async function saveTemplate(
  userId: string,
  template: Omit<FirestoreTemplate, 'userId' | 'createdAt' | 'updatedAt' | 'usageCount'>
): Promise<string> {
  if (!userId) {
    throw new Error('User must be authenticated to save templates');
  }

  const templatesRef = collection(getDb(), 'templates');
  const templateDoc = doc(templatesRef);

  await setDoc(templateDoc, {
    ...template,
    userId,
    createdAt: new Date(),
    updatedAt: new Date(),
    usageCount: 0,
  });

  return templateDoc.id;
}

/**
 * Get user's templates
 */
export async function getUserTemplates(
  userId: string,
  limitCount: number = 50
): Promise<Array<FirestoreTemplate & { id: string }>> {
  const templatesRef = collection(getDb(), 'templates');
  const q = query(
    templatesRef,
    where('userId', '==', userId),
    orderBy('createdAt', 'desc'),
    limit(limitCount)
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...(doc.data() as FirestoreTemplate),
    createdAt: doc.data().createdAt.toDate(),
    updatedAt: doc.data().updatedAt.toDate(),
  }));
}

/**
 * Get public templates (available to all users)
 */
export async function getPublicTemplates(
  limitCount: number = 20
): Promise<Array<FirestoreTemplate & { id: string }>> {
  const templatesRef = collection(getDb(), 'templates');
  const q = query(
    templatesRef,
    where('isPublic', '==', true),
    orderBy('createdAt', 'desc'),
    limit(limitCount)
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...(doc.data() as FirestoreTemplate),
    createdAt: doc.data().createdAt.toDate(),
    updatedAt: doc.data().updatedAt.toDate(),
  }));
}

/**
 * Get template by ID
 */
export async function getTemplate(
  templateId: string
): Promise<(FirestoreTemplate & { id: string }) | null> {
  const templateRef = doc(getDb(), 'templates', templateId);
  const templateSnap = await getDoc(templateRef);

  if (!templateSnap.exists()) {
    return null;
  }

  const data = templateSnap.data();
  return {
    id: templateSnap.id,
    ...(data as FirestoreTemplate),
    createdAt: data.createdAt.toDate(),
    updatedAt: data.updatedAt.toDate(),
  };
}

/**
 * Update template
 */
export async function updateTemplate(
  templateId: string,
  updates: Partial<Omit<FirestoreTemplate, 'userId' | 'createdAt' | 'usageCount'>>
): Promise<void> {
  const templateRef = doc(getDb(), 'templates', templateId);
  await updateDoc(templateRef, {
    ...updates,
    updatedAt: new Date(),
  });
}

/**
 * Delete template
 */
export async function deleteTemplate(templateId: string): Promise<void> {
  const templateRef = doc(getDb(), 'templates', templateId);
  await deleteDoc(templateRef);
}

/**
 * Increment template usage count
 */
export async function incrementTemplateUsage(templateId: string): Promise<void> {
  const templateRef = doc(getDb(), 'templates', templateId);
  const templateSnap = await getDoc(templateRef);

  if (templateSnap.exists()) {
    const currentCount = templateSnap.data().usageCount || 0;
    await updateDoc(templateRef, {
      usageCount: currentCount + 1,
    });
  }
}

// ==========================================
// CERTIFICATE METADATA OPERATIONS (Optional)
// ==========================================

/**
 * Save certificate metadata to Firestore
 * Note: Certificate images are stored in SQLite/PostgreSQL for reliability
 */
export async function saveCertificateMetadata(
  userId: string,
  metadata: Omit<CertificateMetadata, 'certificateId' | 'userId' | 'createdAt'>
): Promise<string> {
  if (!userId) {
    throw new Error('User must be authenticated');
  }

  const certificatesRef = collection(getDb(), 'certificates');
  const certificateDoc = doc(certificatesRef);

  await setDoc(certificateDoc, {
    ...metadata,
    certificateId: certificateDoc.id,
    userId,
    createdAt: new Date(),
  });

  return certificateDoc.id;
}

/**
 * Get user's certificate history
 */
export async function getUserCertificates(
  userId: string,
  limitCount: number = 100
): Promise<Array<CertificateMetadata>> {
  const certificatesRef = collection(getDb(), 'certificates');
  const q = query(
    certificatesRef,
    where('userId', '==', userId),
    orderBy('createdAt', 'desc'),
    limit(limitCount)
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      certificateId: doc.id,
      userId: data.userId,
      templateId: data.templateId,
      recipientName: data.recipientName,
      recipientEmail: data.recipientEmail,
      status: data.status,
      customFields: data.customFields,
      createdAt: data.createdAt.toDate(),
      sentAt: data.sentAt?.toDate(),
      errorMessage: data.errorMessage,
    };
  });
}

/**
 * Update certificate status
 */
export async function updateCertificateStatus(
  certificateId: string,
  status: 'pending' | 'sent' | 'failed',
  errorMessage?: string
): Promise<void> {
  const certificateRef = doc(getDb(), 'certificates', certificateId);
  await updateDoc(certificateRef, {
    status,
    ...(status === 'sent' && { sentAt: new Date() }),
    ...(errorMessage && { errorMessage }),
  });
}

// ==========================================
// UTILITY FUNCTIONS
// ==========================================

/**
 * Get current authenticated user ID
 */
export function getCurrentUserId(): string | null {
  return auth?.currentUser?.uid || null;
}

/**
 * Check if user is authenticated
 */
export function isAuthenticated(): boolean {
  return auth?.currentUser !== null && auth?.currentUser !== undefined;
}

/**
 * Batch delete documents (for cleanup/testing)
 */
export async function batchDeleteCollection(
  collectionName: string,
  batchSize: number = 100
): Promise<number> {
  const collectionRef = collection(getDb(), collectionName);
  const q = query(collectionRef, limit(batchSize));
  const snapshot = await getDocs(q);

  let deletedCount = 0;
  for (const docSnap of snapshot.docs) {
    await deleteDoc(docSnap.ref);
    deletedCount++;
  }

  return deletedCount;
}

export { db };
