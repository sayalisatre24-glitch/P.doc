import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { DEFAULT_USER_PROFILE } from '../data/mockDocuments';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  deleteDocumentFromSupabase,
  getSignedDownloadUrl,
  uploadDocumentToSupabase,
  triggerDocumentDownload,
} from '../services/vaultService';
import type {
  DocumentFileType,
  UploadDocumentPayload,
  UserProfile,
  VaultDocument,
} from '../types/vault';

interface VaultContextValue {
  user: UserProfile;
  isAuthenticated: boolean;
  isAuthReady: boolean;
  isDocumentsLoading: boolean;
  isSupabaseReady: boolean;
  documents: VaultDocument[];
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => void;
  addDocument: (payload: UploadDocumentPayload) => Promise<VaultDocument>;
  updateDocument: (
    id: string,
    updates: Partial<
      Pick<VaultDocument, 'title' | 'fileName' | 'category' | 'description' | 'expiryDate' | 'starred'>
    >,
  ) => Promise<void>;
  deleteDocument: (id: string) => Promise<void>;
  downloadDocument: (doc: VaultDocument) => Promise<void>;
  getDocumentById: (id: string) => VaultDocument | undefined;
}

const VaultContext = createContext<VaultContextValue | undefined>(undefined);

const PROFILE_KEY = 'pdoc-profile-v1';
const AUTH_KEY = 'pdoc-auth-v1';
const docsKeyForUser = (userId: string) => `pdoc-documents-v1:${userId}`;

function localUserIdFromEmail(email: string): string {
  return `usr-${email.trim().toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
}

function detectFileType(fileName: string): DocumentFileType {
  const ext = fileName.split('.').pop()?.toUpperCase();
  if (ext === 'JPG') return 'JPG';
  if (ext === 'JPEG') return 'JPEG';
  if (ext === 'PNG') return 'PNG';
  return 'PDF';
}

function mapRowToDocument(row: Record<string, unknown>): VaultDocument {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    title: String(row.title ?? ''),
    fileName: String(row.file_name ?? ''),
    fileType: (row.file_type as DocumentFileType) || detectFileType(String(row.file_name ?? '')),
    mimeType: String(row.mime_type ?? 'application/octet-stream'),
    sizeBytes: Number(row.size_bytes ?? 0),
    category: String(row.category ?? ''),
    description: String(row.description ?? ''),
    uploadedAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? row.created_at ?? new Date().toISOString()),
    storagePath: String(row.storage_path ?? ''),
    encrypted: true,
    expiryDate: row.expiry_date ? String(row.expiry_date) : undefined,
    starred: Boolean(row.starred),
  };
}

function loadLocalDocuments(userId: string): VaultDocument[] {
  if (!userId) return [];
  try {
    const saved = localStorage.getItem(docsKeyForUser(userId));
    return saved ? (JSON.parse(saved) as VaultDocument[]) : [];
  } catch {
    return [];
  }
}

export function VaultProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem(PROFILE_KEY);
      return saved ? (JSON.parse(saved) as UserProfile) : DEFAULT_USER_PROFILE;
    } catch {
      return DEFAULT_USER_PROFILE;
    }
  });

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    if (isSupabaseConfigured) return false;
    try {
      return localStorage.getItem(AUTH_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [isAuthReady, setIsAuthReady] = useState<boolean>(!isSupabaseConfigured);
  const [isDocumentsLoading, setIsDocumentsLoading] = useState<boolean>(false);
  const [documents, setDocuments] = useState<VaultDocument[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(user));
    } catch {
      // Ignore storage errors
    }
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem(AUTH_KEY, String(isAuthenticated));
    } catch {
      // Ignore storage errors
    }
  }, [isAuthenticated]);

  // Persist user-scoped documents in local mode (never mix between users)
  useEffect(() => {
    if (isSupabaseConfigured || !isAuthenticated || !user.id) return;
    try {
      const serializable = documents.map((d) => ({
        ...d,
        previewUrl: d.previewUrl?.startsWith('blob:') ? undefined : d.previewUrl,
      }));
      localStorage.setItem(docsKeyForUser(user.id), JSON.stringify(serializable));
    } catch {
      // Ignore storage errors
    }
  }, [documents, isAuthenticated, user.id]);

  // Fetch documents strictly for the currently authenticated user
  const fetchUserDocuments = useCallback(async (userId: string) => {
    if (!userId) {
      setDocuments([]);
      return;
    }

    if (isSupabaseConfigured && supabase) {
      setIsDocumentsLoading(true);
      try {
        const { data, error } = await supabase
          .from('documents')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false });

        if (!error && data) {
          setDocuments(data.map((row) => mapRowToDocument(row as Record<string, unknown>)));
        } else {
          setDocuments([]);
        }
      } finally {
        setIsDocumentsLoading(false);
      }
      return;
    }

    setDocuments(loadLocalDocuments(userId));
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      if (isAuthenticated && user.id) {
        setDocuments(loadLocalDocuments(user.id));
      } else {
        setDocuments([]);
      }
      setIsAuthReady(true);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        const authUser = data.session.user;
        const email = authUser.email ?? '';
        const derivedName = email.split('@')[0] || 'User';
        setIsAuthenticated(true);
        setUser((prev) => ({
          ...prev,
          id: authUser.id,
          email,
          fullName: prev.id === authUser.id && prev.fullName ? prev.fullName : derivedName,
        }));
        fetchUserDocuments(authUser.id);
      } else {
        setIsAuthenticated(false);
        setDocuments([]);
      }
      setIsAuthReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        const authUser = session.user;
        const email = authUser.email ?? '';
        const derivedName = email.split('@')[0] || 'User';
        setIsAuthenticated(true);
        setUser((prev) => ({
          ...prev,
          id: authUser.id,
          email,
          fullName: prev.id === authUser.id && prev.fullName ? prev.fullName : derivedName,
        }));
        fetchUserDocuments(authUser.id);
      } else {
        setIsAuthenticated(false);
        setDocuments([]);
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [fetchUserDocuments]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const normalizedEmail = email.trim().toLowerCase();
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (error) throw error;
        if (data.user) {
          const derivedName = (data.user.email ?? normalizedEmail).split('@')[0] || 'User';
          setUser((prev) => ({
            ...prev,
            id: data.user.id,
            email: data.user.email ?? normalizedEmail,
            fullName: prev.id === data.user.id && prev.fullName ? prev.fullName : derivedName,
          }));
          setIsAuthenticated(true);
          await fetchUserDocuments(data.user.id);
        }
        return;
      }

      await new Promise((res) => setTimeout(res, 300));
      const userId = localUserIdFromEmail(normalizedEmail);
      const derivedName = normalizedEmail.split('@')[0] || 'User';
      setUser({
        ...DEFAULT_USER_PROFILE,
        id: userId,
        email: normalizedEmail,
        fullName: derivedName,
      });
      setIsAuthenticated(true);
      setDocuments(loadLocalDocuments(userId));
    },
    [fetchUserDocuments],
  );

  const signUp = useCallback(
    async (email: string, password: string) => {
      const normalizedEmail = email.trim().toLowerCase();
      const derivedName = normalizedEmail.split('@')[0] || 'User';
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
        });
        if (error) throw error;
        if (data.user) {
          setUser({
            ...DEFAULT_USER_PROFILE,
            id: data.user.id,
            email: normalizedEmail,
            fullName: derivedName,
            memberSince: new Date().toISOString().slice(0, 10),
          });
          setDocuments([]);
        }
        setIsAuthenticated(Boolean(data.session));
        return;
      }

      await new Promise((res) => setTimeout(res, 300));
      const userId = localUserIdFromEmail(normalizedEmail);
      setUser({
        ...DEFAULT_USER_PROFILE,
        id: userId,
        email: normalizedEmail,
        fullName: derivedName,
        memberSince: new Date().toISOString().slice(0, 10),
      });
      setIsAuthenticated(true);
      // Brand new user always starts with zero documents (never overwrite existing local user docs)
      setDocuments(loadLocalDocuments(userId));
    },
    [],
  );

  const resetPassword = useCallback(async (email: string) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth`,
      });
      if (error) throw error;
      return;
    }
    await new Promise((res) => setTimeout(res, 250));
  }, []);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setIsAuthenticated(false);
    setDocuments([]);
  }, []);

  const updateProfile = useCallback((updates: Partial<UserProfile>) => {
    setUser((prev) => ({ ...prev, ...updates }));
  }, []);

  const addDocument = useCallback(
    async (payload: UploadDocumentPayload): Promise<VaultDocument> => {
      if (!user.id) {
        throw new Error('Please sign in to upload documents.');
      }

      const now = new Date().toISOString();
      const fileType = detectFileType(payload.file.name);
      let storagePath = `${user.id}/${Date.now()}_${payload.file.name.replace(/\s+/g, '_')}`;
      let previewUrl = URL.createObjectURL(payload.file);

      if (isSupabaseConfigured && supabase) {
        const result = await uploadDocumentToSupabase(user.id, payload);
        if (result) {
          storagePath = result.storagePath;
          if (result.signedUrl) previewUrl = result.signedUrl;
        }

        const { data: inserted, error: dbError } = await supabase
          .from('documents')
          .insert({
            user_id: user.id,
            title: payload.title.trim(),
            file_name: payload.file.name,
            file_type: fileType,
            mime_type: payload.file.type || 'application/octet-stream',
            size_bytes: payload.file.size,
            category: payload.category,
            description: payload.description.trim(),
            storage_path: storagePath,
            expiry_date: payload.expiryDate || null,
            starred: false,
          })
          .select()
          .single();

        if (dbError) throw dbError;
        const created = mapRowToDocument(inserted as Record<string, unknown>);
        created.previewUrl = previewUrl;
        setDocuments((prev) => [created, ...prev]);
        return created;
      }

      const newDoc: VaultDocument = {
        id: `doc-${Date.now()}`,
        userId: user.id,
        title: payload.title.trim(),
        fileName: payload.file.name,
        fileType,
        mimeType: payload.file.type || 'application/octet-stream',
        sizeBytes: payload.file.size,
        category: payload.category,
        description: payload.description.trim(),
        uploadedAt: now,
        updatedAt: now,
        storagePath,
        previewUrl,
        encrypted: true,
        expiryDate: payload.expiryDate || undefined,
        starred: false,
      };

      setDocuments((prev) => [newDoc, ...prev]);
      return newDoc;
    },
    [user.id],
  );

  const updateDocument = useCallback(
    async (
      id: string,
      updates: Partial<
        Pick<VaultDocument, 'title' | 'fileName' | 'category' | 'description' | 'expiryDate' | 'starred'>
      >,
    ) => {
      const target = documents.find((d) => d.id === id);
      if (!target) {
        throw new Error('Document not found.');
      }
      if (!user.id || (target.userId && target.userId !== user.id)) {
        throw new Error('You do not have permission to modify this document.');
      }

      if (isSupabaseConfigured && supabase) {
        const dbUpdates: Record<string, unknown> = {
          updated_at: new Date().toISOString(),
        };
        if (updates.title !== undefined) dbUpdates.title = updates.title;
        if (updates.fileName !== undefined) dbUpdates.file_name = updates.fileName;
        if (updates.category !== undefined) dbUpdates.category = updates.category;
        if (updates.description !== undefined) dbUpdates.description = updates.description;
        if (updates.expiryDate !== undefined) dbUpdates.expiry_date = updates.expiryDate || null;
        if (updates.starred !== undefined) dbUpdates.starred = updates.starred;

        const { error } = await supabase
          .from('documents')
          .update(dbUpdates)
          .eq('id', id)
          .eq('user_id', user.id);

        if (error) throw error;
      }

      setDocuments((prev) =>
        prev.map((doc) =>
          doc.id === id ? { ...doc, ...updates, updatedAt: new Date().toISOString() } : doc,
        ),
      );
    },
    [documents, user.id],
  );

  const deleteDocument = useCallback(
    async (id: string) => {
      const target = documents.find((d) => d.id === id);
      if (target && isSupabaseConfigured && supabase && user.id) {
        await deleteDocumentFromSupabase(target.storagePath);
        const { error } = await supabase
          .from('documents')
          .delete()
          .eq('id', id)
          .eq('user_id', user.id);
        if (error) throw error;
      }
      setDocuments((prev) => prev.filter((doc) => doc.id !== id));
    },
    [documents, user.id],
  );

  const downloadDocument = useCallback(async (doc: VaultDocument) => {
    if (isSupabaseConfigured) {
      const signedUrl = await getSignedDownloadUrl(doc.storagePath);
      if (signedUrl) {
        window.open(signedUrl, '_blank', 'noopener,noreferrer');
        return;
      }
    }
    triggerDocumentDownload(doc);
  }, []);

  const getDocumentById = useCallback(
    (id: string) => documents.find((d) => d.id === id && (!user.id || d.userId === user.id)),
    [documents, user.id],
  );

  return (
    <VaultContext.Provider
      value={{
        user,
        isAuthenticated,
        isAuthReady,
        isDocumentsLoading,
        isSupabaseReady: isSupabaseConfigured,
        documents,
        signIn,
        signUp,
        resetPassword,
        signOut,
        updateProfile,
        addDocument,
        updateDocument,
        deleteDocument,
        downloadDocument,
        getDocumentById,
      }}
    >
      {children}
    </VaultContext.Provider>
  );
}

export function useVault(): VaultContextValue {
  const ctx = useContext(VaultContext);
  if (!ctx) throw new Error('useVault must be used within VaultProvider');
  return ctx;
}
