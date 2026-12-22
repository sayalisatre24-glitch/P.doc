import type { UserProfile } from '../types/vault';

export const DEFAULT_USER_PROFILE: UserProfile = {
  id: '',
  fullName: '',
  email: '',
  avatarUrl: '/images/image_1.png',
  memberSince: new Date().toISOString().slice(0, 10),
  encryptionAlgorithm: 'AES-256-GCM',
  twoFactorEnabled: false,
  autoLockMinutes: 15,
  storageQuotaBytes: 5 * 1024 * 1024 * 1024, // 5 GB
};
