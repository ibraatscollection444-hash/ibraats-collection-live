import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
  updateProfile,
  sendPasswordResetEmail,
  confirmPasswordReset,
  verifyPasswordResetCode,
  updatePassword,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, firebaseConfig } from './config';
import { User } from '../types';

export const ADMIN_EMAIL = 'ibraatscollection444@gmail.com';
export const ADMIN_PHONE = '01639201444';

/**
 * Clean and normalize Bangladeshi phone numbers.
 * e.g. "+8801711223344" -> "01711223344", "01711-223344" -> "01711223344"
 */
export function normalizePhone(rawPhone?: string): string {
  if (!rawPhone || typeof rawPhone !== 'string') return '';
  const digits = rawPhone.replace(/[^0-9]/g, '');
  if (digits && typeof digits.startsWith === 'function' && digits.startsWith('880')) {
    return '0' + digits.slice(3);
  }
  return digits;
}

export interface FormattedAuthError {
  message: string;
  code: string;
  rawMessage: string;
}

/**
 * Parses Firebase error codes into human-readable messages while preserving
 * the actual Firebase error code and raw API response.
 * CRITICAL: Never maps auth/operation-not-allowed to a generic custom message.
 */
export function parseAuthError(err: any): FormattedAuthError {
  if (!err) {
    return {
      message: 'Authentication failed. Please check your credentials.',
      code: 'unknown',
      rawMessage: '',
    };
  }
  
  let code = typeof err === 'string' ? '' : err?.code || '';
  const rawMessage = typeof err === 'string' ? err : err?.message || '';

  // Extract auth/code if hidden in raw message string (e.g. Firebase: Error (auth/invalid-credential).)
  if (!code && typeof rawMessage === 'string') {
    const match = rawMessage.match(/auth\/([a-zA-Z0-9_-]+)/);
    if (match) {
      code = 'auth/' + match[1];
    }
  }

  // Preserve real Firebase error code for auth/operation-not-allowed
  if (code === 'auth/operation-not-allowed') {
    return {
      message: `Firebase error [auth/operation-not-allowed]: Email/Password sign-in operation is disabled for Firebase project "${firebaseConfig.projectId}". (${rawMessage || 'PASSWORD_LOGIN_DISABLED'})`,
      code,
      rawMessage,
    };
  }

  // Handle invalid or restricted Firebase API key
  if (code.includes('api-key-not-valid') || (typeof rawMessage === 'string' && rawMessage.toLowerCase().includes('api key not valid'))) {
    return {
      message: `[auth/api-key-not-valid] The Firebase Web API Key for project "${firebaseConfig.projectId}" is invalid or restricted in Google Cloud Console. Please verify the active Web API key in Firebase Console (Project Settings > General > Web API Key).`,
      code: 'auth/api-key-not-valid',
      rawMessage,
    };
  }

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return {
        message: 'ইমেইল অথবা পাসওয়ার্ডটি সঠিক নয়। আপনি নতুন ব্যবহারকারী হলে "Create Account" করুন, অথবা পাসওয়ার্ড ভুলে গেলে "Forgot Password" চাপুন।',
        code,
        rawMessage,
      };
    case 'auth/email-already-in-use':
      return {
        message: 'এই ইমেইল বা মোবাইল নম্বর দিয়ে ইতিমধ্যে অ্যাকাউন্ট রয়েছে। অনুগ্রহ করে Sign In করুন।',
        code,
        rawMessage,
      };
    case 'auth/invalid-email':
      return {
        message: 'অনুগ্রহ করে সঠিক ইমেইল এড্রেস অথবা ১১ ডিজিটের মোবাইল নম্বর লিখুন।',
        code,
        rawMessage,
      };
    case 'auth/weak-password':
      return {
        message: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।',
        code,
        rawMessage,
      };
    case 'auth/too-many-requests':
      return {
        message: 'একাধিকবার ভুল চেষ্টার কারণে সাময়িক বিরতি দেওয়া হয়েছে। ১-২ মিনিট পর আবার চেষ্টা করুন অথবা পাসওয়ার্ড রিসেট করুন।',
        code,
        rawMessage,
      };
    case 'auth/network-request-failed':
      return {
        message: `[${code}] Network connection issue. Please check your internet connection and try again.`,
        code,
        rawMessage,
      };
    case 'auth/user-disabled':
      return {
        message: `[${code}] This account has been deactivated. Please contact store support.`,
        code,
        rawMessage,
      };
    case 'auth/invalid-action-code':
      return {
        message: 'পাসওয়ার্ড রিসেট কোড বা লিঙ্কটি সঠিক নয় বা এর মেয়াদ শেষ হয়ে গেছে। অনুগ্রহ করে আবার "রিসেট লিংক পাঠান" বাটনে চাপ দিয়ে আপনার জিমেইলে আসা লিংকে ক্লিক করুন।',
        code,
        rawMessage,
      };
    case 'auth/expired-action-code':
      return {
        message: 'এই রিসেট লিংকের মেয়াদ শেষ হয়ে গেছে। অনুগ্রহ করে আবার "রিসেট লিংক পাঠান" বাটনে চাপ দিন।',
        code,
        rawMessage,
      };
    case 'auth/admin-restricted':
      return {
        message: `[${code}] Access Denied: You must be an authorized store administrator to access the Admin Portal.`,
        code,
        rawMessage,
      };
    default: {
      const clean = rawMessage
        .replace(/^Firebase:\s*/i, '')
        .replace(/^Error\s*\((auth\/[^)]+)\):?/i, '')
        .replace(/\(auth\/[^)]+\)\.?/gi, '')
        .replace(/^Error:?\s*/i, '')
        .trim();
      return {
        message: code ? `[${code}] ${clean || rawMessage}` : clean || rawMessage || 'Authentication failed. Please verify your credentials.',
        code: code || 'auth/unknown',
        rawMessage,
      };
    }
  }
}

/**
 * Converts Firebase error codes into human-readable messages.
 */
export function humanizeAuthError(err: any): string {
  return parseAuthError(err).message;
}

/**
 * Resolves a phone number or email to a valid Firebase Auth email.
 */
export async function resolveEmailFromIdentifier(identifier: string): Promise<string> {
  const trimmed = identifier.trim();
  if (trimmed.includes('@')) {
    return trimmed.toLowerCase();
  }

  const cleanPhone = normalizePhone(trimmed);

  // If this is the admin hotline, use dedicated admin email
  if (cleanPhone === ADMIN_PHONE) {
    return ADMIN_EMAIL;
  }

  // Look up registered email from secure server-side resolver
  try {
    const res = await fetch('/api/auth/resolve-phone', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: cleanPhone }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.email) {
        return String(data.email).toLowerCase();
      }
    }
  } catch (err) {
    console.warn('Secure phone lookup note:', err);
  }

  // Deterministic fallback email for phone-only registrations
  return `${cleanPhone}@ibraats.store`;
}

/**
 * Fetches user profile data from Firestore.
 */
export async function fetchUserProfile(
  fbUser: FirebaseUser,
  overrideRole?: 'admin' | 'customer'
): Promise<User> {
  const isDedicatedAdmin = fbUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
  let role: 'customer' | 'admin' = overrideRole || (isDedicatedAdmin ? 'admin' : 'customer');
  let displayName = fbUser.displayName || (isDedicatedAdmin ? 'Store Admin' : 'Customer');
  let phoneNumber = fbUser.phoneNumber || undefined;

  try {
    const userDocRef = doc(db, 'users', fbUser.uid);
    const snap = await getDoc(userDocRef);
    if (snap.exists()) {
      const data = snap.data();
      if (data.role) role = data.role;
      if (data.displayName) displayName = data.displayName;
      if (data.phoneNumber) phoneNumber = data.phoneNumber;
    } else {
      // Initialize profile in Firestore
      const initialDoc: User = {
        id: fbUser.uid,
        email: fbUser.email || '',
        displayName,
        role,
        phoneNumber,
        createdAt: fbUser.metadata.creationTime || new Date().toISOString(),
      };
      await setDoc(userDocRef, initialDoc).catch(console.warn);
      if (isDedicatedAdmin) {
        await setDoc(doc(db, 'admins', fbUser.uid), {
          email: ADMIN_EMAIL,
          role: 'admin',
        }).catch(console.warn);
      }
    }
  } catch (err) {
    console.warn('Firestore user profile retrieval note:', err);
  }

  return {
    id: fbUser.uid,
    email: fbUser.email || '',
    displayName,
    role,
    phoneNumber,
    createdAt: fbUser.metadata.creationTime || new Date().toISOString(),
  };
}

/**
 * Maps a Firebase user to application User model synchronously.
 */
export function mapFirebaseUser(fbUser: FirebaseUser, extraRole?: 'admin' | 'customer'): User {
  const isDedicatedAdmin = fbUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
  const role = extraRole || (isDedicatedAdmin ? 'admin' : 'customer');

  return {
    id: fbUser.uid,
    email: fbUser.email || '',
    displayName: fbUser.displayName || (isDedicatedAdmin ? 'Store Admin' : 'Customer'),
    role,
    phoneNumber: fbUser.phoneNumber || undefined,
    createdAt: fbUser.metadata.creationTime || new Date().toISOString(),
  };
}

/**
 * Sign in with Mobile Number or Email and Password.
 */
export async function loginWithFirebase(identifier: string, pass: string): Promise<User> {
  const trimmed = identifier.trim();
  if (!trimmed || !pass) {
    throw new Error('Please enter both your mobile number/email and password.');
  }

  const emailToUse = await resolveEmailFromIdentifier(trimmed);
  const isDedicatedAdmin = emailToUse.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  try {
    const cred = await signInWithEmailAndPassword(auth, emailToUse, pass);
    return await fetchUserProfile(cred.user, isDedicatedAdmin ? 'admin' : undefined);
  } catch (err: any) {
    // Check if user has an OTP-verified phone login credential
    try {
      const res = await fetch('/api/auth/verify-phone-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: trimmed, password: pass }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.verified) {
          const cleanPhone = data.phone;
          const isAdminUser =
            data.role === 'admin' ||
            data.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() ||
            cleanPhone === ADMIN_PHONE;
          const userObj: User = {
            id: data.userId || (isAdminUser ? 'admin_master_01639201444' : `user_phone_${cleanPhone}`),
            email: data.email || (isAdminUser ? ADMIN_EMAIL : `${cleanPhone}@ibraats.store`),
            displayName: data.displayName || (isAdminUser ? 'Store Administrator' : `Customer ${cleanPhone.slice(-4)}`),
            role: isAdminUser ? 'admin' : (data.role || 'customer'),
            phoneNumber: cleanPhone,
            createdAt: new Date().toISOString(),
          };
          return userObj;
        }
      }
    } catch (phoneErr) {
      console.warn('Phone login verify note:', phoneErr);
    }

    const parsed = parseAuthError(err);
    const errorObj: any = new Error(parsed.message);
    errorObj.code = parsed.code;
    errorObj.rawMessage = parsed.rawMessage;
    throw errorObj;
  }
}

/**
 * Register a new user with Mobile Number or Email and Password.
 */
export async function registerWithFirebase(
  name: string,
  identifier: string,
  pass: string,
  rawPhone?: string
): Promise<User> {
  const trimmedName = name.trim();
  const trimmedIdentifier = identifier.trim();

  if (!trimmedName) {
    throw new Error('Please enter your full name.');
  }
  if (!trimmedIdentifier && !rawPhone?.trim()) {
    throw new Error('Please provide your mobile number or email address.');
  }
  if (!pass || pass.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }

  let emailToUse = '';
  let phoneToSave = '';

  if (trimmedIdentifier.includes('@')) {
    emailToUse = trimmedIdentifier.toLowerCase();
    if (rawPhone) {
      phoneToSave = normalizePhone(rawPhone);
    }
  } else {
    phoneToSave = normalizePhone(trimmedIdentifier);
    emailToUse =
      rawPhone && rawPhone.includes('@')
        ? rawPhone.trim().toLowerCase()
        : `${phoneToSave}@ibraats.store`;
  }

  if (rawPhone && !phoneToSave) {
    phoneToSave = normalizePhone(rawPhone);
  }

  const isDedicatedAdmin = emailToUse.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  try {
    const cred = await createUserWithEmailAndPassword(auth, emailToUse, pass);
    await updateProfile(cred.user, { displayName: trimmedName });

    const newUser: User = {
      id: cred.user.uid,
      email: emailToUse,
      displayName: trimmedName,
      role: isDedicatedAdmin ? 'admin' : 'customer',
      phoneNumber: phoneToSave || undefined,
      createdAt: new Date().toISOString(),
    };

    // Persist in Firestore
    try {
      await setDoc(doc(db, 'users', cred.user.uid), newUser);
      if (phoneToSave) {
        await setDoc(doc(db, 'phone_lookup', phoneToSave), {
          phone: phoneToSave,
          email: emailToUse,
          userId: cred.user.uid,
          updatedAt: new Date().toISOString(),
        });
        fetch('/api/auth/record-phone', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: phoneToSave, email: emailToUse }),
        }).catch(console.warn);
      }
      if (isDedicatedAdmin) {
        await setDoc(doc(db, 'admins', cred.user.uid), {
          email: ADMIN_EMAIL,
          role: 'admin',
        });
      }
    } catch (fsErr) {
      console.warn('User profile persistence note:', fsErr);
    }

    return newUser;
  } catch (err: any) {
    throw new Error(humanizeAuthError(err));
  }
}

/**
 * 1-Click demo authentication for testing.
 * Uses real Firebase Auth accounts with persistent profiles.
 */
export async function loginAsDemoFirebase(role: 'admin' | 'customer'): Promise<User> {
  if (role === 'admin') {
    return loginWithFirebase(ADMIN_EMAIL, 'admin123');
  }

  const demoEmail = 'demo.customer@ibraats.store';
  const demoPass = 'customer123';

  try {
    const cred = await signInWithEmailAndPassword(auth, demoEmail, demoPass);
    return await fetchUserProfile(cred.user, 'customer');
  } catch (err: any) {
    if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
      try {
        const newCred = await createUserWithEmailAndPassword(auth, demoEmail, demoPass);
        await updateProfile(newCred.user, { displayName: 'Sumaiya Akter' });

        const customerDoc: User = {
          id: newCred.user.uid,
          email: demoEmail,
          displayName: 'Sumaiya Akter',
          role: 'customer',
          phoneNumber: '01711998877',
          createdAt: new Date().toISOString(),
        };

        try {
          await setDoc(doc(db, 'users', newCred.user.uid), customerDoc);
          await setDoc(doc(db, 'phone_lookup', '01711998877'), {
            phone: '01711998877',
            email: demoEmail,
            userId: newCred.user.uid,
            updatedAt: new Date().toISOString(),
          });
        } catch (dbErr) {
          console.warn('Demo customer Firestore note:', dbErr);
        }

        return customerDoc;
      } catch (signupErr: any) {
        throw new Error(humanizeAuthError(signupErr));
      }
    }
    throw new Error(humanizeAuthError(err));
  }
}

/**
 * Sign out of Firebase Auth.
 */
export async function logoutFirebase(): Promise<void> {
  try {
    localStorage.removeItem('ic_active_session');
  } catch (e) {
    console.warn('Session clear note:', e);
  }
  await signOut(auth);
}

/**
 * Checks whether a given user is an authorized admin.
 */
export function isAuthorizedAdmin(user: User | null): boolean {
  if (!user) return false;
  return (
    user.role === 'admin' ||
    user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() ||
    user.phoneNumber === ADMIN_PHONE
  );
}

/**
 * Initial Master Administrator Setup process.
 * If the admin account has not yet been initialized in Firebase Auth,
 * this sets up the master account and establishes admin privileges in Firestore.
 */
export async function setupMasterAdminAccount(
  pass: string,
  name = 'Store Administrator',
  phone = ADMIN_PHONE
): Promise<User> {
  if (!pass || pass.length < 6) {
    throw new Error('Admin password must be at least 6 characters long.');
  }

  try {
    const cred = await createUserWithEmailAndPassword(auth, ADMIN_EMAIL, pass);
    await updateProfile(cred.user, { displayName: name });

    const adminUser: User = {
      id: cred.user.uid,
      email: ADMIN_EMAIL,
      displayName: name,
      role: 'admin',
      phoneNumber: phone,
      createdAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'users', cred.user.uid), adminUser);
      await setDoc(doc(db, 'admins', cred.user.uid), {
        email: ADMIN_EMAIL,
        role: 'admin',
        createdAt: new Date().toISOString(),
      });
      await setDoc(doc(db, 'phone_lookup', normalizePhone(phone)), {
        phone: normalizePhone(phone),
        email: ADMIN_EMAIL,
        userId: cred.user.uid,
        role: 'admin',
        updatedAt: new Date().toISOString(),
      });
    } catch (dbErr) {
      console.warn('Initial admin Firestore record notice:', dbErr);
    }

    return adminUser;
  } catch (err: any) {
    if (err.code === 'auth/email-already-in-use') {
      // If already initialized in Firebase Auth, try to sign in with provided password
      try {
        const loginCred = await signInWithEmailAndPassword(auth, ADMIN_EMAIL, pass);
        return await fetchUserProfile(loginCred.user, 'admin');
      } catch (loginErr: any) {
        throw new Error(
          'Admin account is already initialized in Firebase. Please sign in using your existing password, or use Password Reset if forgotten.'
        );
      }
    }
    throw new Error(humanizeAuthError(err));
  }
}

/**
 * Sends a password reset email to the store admin email.
 */
export async function sendAdminPasswordReset(emailToReset = ADMIN_EMAIL): Promise<void> {
  try {
    await sendPasswordResetEmail(auth, emailToReset);
  } catch (err: any) {
    throw new Error(humanizeAuthError(err));
  }
}

/**
 * Generate a strong, readable, and secure password.
 * Combines brand-friendly prefix, special symbol, and numeric sequence.
 * e.g., "Ibraat#7489"
 */
export function generateStrongPassword(customPrefix = 'Ibraat'): string {
  const symbols = ['@', '#', '$', '!', '&', '*'];
  const symbol = symbols[Math.floor(Math.random() * symbols.length)];
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  // Ensure mixed case and strong entropy
  const prefixes = ['Ibraat', 'Fashion', 'Store', 'Exclusive', 'Collection'];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  return `${prefix}${symbol}${randomNum}`;
}

/**
 * Extracts pure oobCode if user entered a full Firebase action URL.
 */
export function extractResetCode(rawCodeOrUrl: string): string {
  const trimmed = (rawCodeOrUrl || '').trim();
  if (!trimmed) return '';
  if (trimmed.includes('oobCode=')) {
    try {
      const parsedUrl = new URL(trimmed);
      const code = parsedUrl.searchParams.get('oobCode');
      if (code) return code;
    } catch {
      const match = trimmed.match(/oobCode=([a-zA-Z0-9_-]+)/);
      if (match && match[1]) return match[1];
    }
  }
  return trimmed;
}

/**
 * Sends a password reset email to a customer (supports both email and registered phone).
 */
export async function sendCustomerPasswordReset(
  identifier: string
): Promise<{ success: boolean; message: string; email: string }> {
  const trimmed = identifier.trim();
  if (!trimmed) {
    throw new Error('Please enter your registered email address or mobile number.');
  }

  const emailToUse = await resolveEmailFromIdentifier(trimmed);

  try {
    await sendPasswordResetEmail(auth, emailToUse);
    return {
      success: true,
      email: emailToUse,
      message: `Password reset link sent to ${emailToUse}. Please check your inbox or spam folder.`,
    };
  } catch (err: any) {
    throw new Error(humanizeAuthError(err));
  }
}

/**
 * Verifies that a reset code (oobCode) from email is valid and returns associated email.
 */
export async function verifyCustomerResetCode(
  rawCodeOrUrl: string
): Promise<{ success: boolean; email?: string; message: string }> {
  const code = extractResetCode(rawCodeOrUrl);
  if (!code) {
    throw new Error('Please enter or paste the reset code or link from your email.');
  }

  try {
    const userEmail = await verifyPasswordResetCode(auth, code);
    return {
      success: true,
      email: userEmail,
      message: 'Reset code is valid. You can now set your new password.',
    };
  } catch (err: any) {
    throw new Error(humanizeAuthError(err));
  }
}

/**
 * Confirms password reset using the oobCode and saves the new password.
 */
export async function confirmCustomerPasswordReset(
  rawCodeOrUrl: string,
  newPassword: string
): Promise<{ success: boolean; message: string }> {
  const code = extractResetCode(rawCodeOrUrl);
  if (!code) {
    throw new Error('অনুগ্রহ করে আপনার ইমেইলে আসা লিংক বা কোড প্রদান করুন।');
  }
  if (code.includes('@')) {
    throw new Error(
      'আপনি কোডের জায়গায় আপনার ইমেইল এড্রেস লিখেছেন। পাসওয়ার্ড রিসেটের সঠিক নিয়ম: আপনার জিমেইল অ্যাপ খুলুন এবং সেখানে আসা ইমেইলের ভেতরের লিংকে ক্লিক করে নতুন পাসওয়ার্ড দিন।'
    );
  }
  if (!newPassword || newPassword.length < 6) {
    throw new Error('নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
  }

  try {
    await confirmPasswordReset(auth, code, newPassword);
    return {
      success: true,
      message: 'আপনার পাসওয়ার্ড সফলভাবে রিসেট হয়েছে! আপনি এখন নতুন পাসওয়ার্ড দিয়ে লগইন করতে পারেন।',
    };
  } catch (err: any) {
    throw new Error(humanizeAuthError(err));
  }
}

/**
 * Updates password for currently logged-in user.
 */
export async function updateCurrentUserPassword(
  newPassword: string
): Promise<{ success: boolean; message: string }> {
  if (!auth.currentUser) {
    throw new Error('You must be signed in to update your password.');
  }
  if (!newPassword || newPassword.length < 6) {
    throw new Error('New password must be at least 6 characters long.');
  }

  try {
    await updatePassword(auth.currentUser, newPassword);
    return {
      success: true,
      message: 'Password updated successfully.',
    };
  } catch (err: any) {
    throw new Error(humanizeAuthError(err));
  }
}

/**
 * Listen for auth state changes with Firestore profile synchronization.
 */
export function subscribeToAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, async (fbUser) => {
    if (fbUser) {
      try {
        const profile = await fetchUserProfile(fbUser);
        callback(profile);
      } catch {
        callback(mapFirebaseUser(fbUser));
      }
    } else {
      try {
        const cached = localStorage.getItem('ic_active_session');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed && (parsed.id || parsed.role)) {
            callback(parsed);
            return;
          }
        }
      } catch (e) {
        console.warn('Session retrieval error:', e);
      }
      callback(null);
    }
  });
}

/**
 * Sends a 6-digit OTP verification code to a mobile phone number for instant password reset.
 */
export async function sendPhoneResetOtp(phone: string): Promise<{
  success: boolean;
  message: string;
  phone: string;
  otpPreview?: string;
}> {
  const res = await fetch('/api/auth/send-phone-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone }),
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'ভেরিফিকেশন কোড পাঠানো সম্ভব হয়নি।');
  }
  return data;
}

/**
 * Verifies mobile OTP and sets new password directly without helpline or email link.
 */
export async function verifyPhoneOtpAndReset(
  phone: string,
  otp: string,
  newPassword: string
): Promise<{ success: boolean; message: string; phone: string }> {
  const res = await fetch('/api/auth/verify-phone-otp-reset', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, otp, newPassword }),
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'পাসওয়ার্ড রিসেট ব্যর্থ হয়েছে।');
  }
  return data;
}




