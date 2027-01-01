import { deleteObject, getStorage, ref } from 'firebase/storage';
import { app, auth, isVerifiedAdminUser } from '../firebase';

/**
 * Legacy helper solely for cleaning up previously uploaded Firebase Storage objects
 * if the admin deletes an older `sourceType: 'storage'` media record.
 * New uploads use compressed inline Firestore storage without requiring Firebase Storage or Blaze billing.
 */
export async function deleteLegacyStorageObject(storagePath: string): Promise<void> {
  if (!storagePath) return;
  const user = auth.currentUser;
  if (!isVerifiedAdminUser(user)) {
    throw new Error('Unauthorized: Admin sign-in required.');
  }
  try {
    const storage = getStorage(app);
    await deleteObject(ref(storage, storagePath));
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    // Ignore missing object or unconfigured bucket so Firestore cleanup can still proceed cleanly
    if (
      code === 'storage/object-not-found' ||
      code === 'storage/bucket-not-found' ||
      code === 'storage/unauthorized'
    ) {
      return;
    }
    console.warn('Legacy Storage object cleanup skipped:', code || err);
  }
}
