export type DocumentCategory = string;

export type DocumentFileType = 'PDF' | 'JPG' | 'JPEG' | 'PNG';

export interface VaultDocument {
  id: string;
  userId: string;
  title: string;
  fileName: string;
  fileType: DocumentFileType;
  mimeType: string;
  sizeBytes: number;
  category: DocumentCategory;
  description: string;
  uploadedAt: string;
  updatedAt: string;
  storagePath: string;
  previewUrl?: string;
  encrypted: boolean;
  expiryDate?: string;
  starred?: boolean;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  avatarUrl: string;
  memberSince: string;
  encryptionAlgorithm: string;
  twoFactorEnabled: boolean;
  autoLockMinutes: number;
  storageQuotaBytes: number;
}

export interface UploadDocumentPayload {
  file: File;
  title: string;
  category: DocumentCategory;
  description: string;
  expiryDate?: string;
}

export const DOCUMENT_CATEGORIES: DocumentCategory[] = [];
