import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore'
import type { User } from 'firebase/auth'

import { db } from '@/lib/firebase'
import {
  DEFAULT_THEME,
  isMonochromeTheme,
  MONOCHROME_DARK_THEME,
  MONOCHROME_LIGHT_THEME,
  normalizeTheme,
} from '@/lib/themes'
import type { AppTheme, ColorMode, UserDocument } from '@/types/models'

function requireDb() {
  if (!db) {
    throw new Error('Cloud Firestore is not configured.')
  }

  return db
}

export async function createUserDocument(user: User, displayName?: string) {
  const database = requireDb()

  await setDoc(doc(database, 'users', user.uid), {
    uid: user.uid,
    displayName: displayName?.trim() || user.displayName || 'DAIL member',
    email: user.email || '',
    theme: DEFAULT_THEME,
    createdAt: serverTimestamp(),
  } satisfies Omit<UserDocument, 'createdAt'> & { createdAt: unknown })
}

export async function ensureUserDocument(user: User, displayName?: string) {
  const database = requireDb()
  const userRef = doc(database, 'users', user.uid)
  const existingUser = await getDoc(userRef)

  if (!existingUser.exists()) {
    await createUserDocument(user, displayName)
    return
  }

  const existingData = existingUser.data() as UserDocument
  const nextDisplayName =
    displayName?.trim() || user.displayName || existingData.displayName || 'DAIL member'

  if (nextDisplayName && nextDisplayName !== existingData.displayName) {
    await updateDoc(userRef, {
      displayName: nextDisplayName,
    })
  }
}

export function subscribeToUserProfile(
  uid: string,
  onData: (user: UserDocument | null) => void,
  onError?: (error: unknown) => void,
) {
  if (!db) {
    onData(null)
    return () => {}
  }

  return onSnapshot(
    doc(db, 'users', uid),
    (snapshot) => {
      onData(snapshot.exists() ? (snapshot.data() as UserDocument) : null)
    },
    (error) => {
      onData(null)
      onError?.(error)
    },
  )
}

function isPermissionError(error: unknown) {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error.code === 'permission-denied' || error.code === 'unauthenticated')
  )
}

export async function updateUserTheme(
  uid: string,
  theme: AppTheme,
  mode?: ColorMode,
) {
  const userRef = doc(requireDb(), 'users', uid)
  const normalizedTheme = normalizeTheme(theme)
  const compatibilityTheme =
    mode && isMonochromeTheme(theme)
      ? mode === 'light'
        ? MONOCHROME_LIGHT_THEME
        : MONOCHROME_DARK_THEME
      : theme

  try {
    // Accent colors retain their existing Firestore values. Light/dark mode is
    // stored separately in the browser, so older rules continue to work.
    await updateDoc(userRef, { theme: normalizedTheme })
  } catch (error) {
    // Retain compatibility with older rules that accepted only one of the
    // original monochrome values. Never hide other Firestore failures.
    if (
      !isMonochromeTheme(theme) ||
      !isPermissionError(error) ||
      compatibilityTheme === normalizedTheme
    ) {
      throw error
    }

    await updateDoc(userRef, { theme: compatibilityTheme })
  }
}

export async function updateUserDisplayName(uid: string, displayName: string) {
  await updateDoc(doc(requireDb(), 'users', uid), {
    displayName: displayName.trim(),
  })
}
