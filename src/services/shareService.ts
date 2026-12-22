import { isSupabaseConfigured, STORAGE_BUCKET, supabase } from '../lib/supabase';
import type { VaultDocument } from '../types/vault';

export const SHARE_LINK_TTL_SECONDS = 15 * 60; // 15 minutes

export interface ShareResult {
  ok: boolean;
  message: string;
  mode?: 'file' | 'link' | 'cancelled';
}

function assertOwnership(doc: VaultDocument, currentUserId: string): void {
  if (!currentUserId || (doc.userId && doc.userId !== currentUserId)) {
    throw new Error('You do not have permission to share this document.');
  }
}

export function isWebShareSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

export async function getTemporarySignedShareUrl(
  doc: VaultDocument,
  currentUserId: string,
  expiresInSeconds: number = SHARE_LINK_TTL_SECONDS,
): Promise<{ url: string; isTemporarySigned: boolean; expiresInMinutes: number }> {
  assertOwnership(doc, currentUserId);

  if (isSupabaseConfigured && supabase) {
    // Always use temporary signed URLs (never getPublicUrl)
    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .createSignedUrl(doc.storagePath, expiresInSeconds);

    if (error || !data?.signedUrl) {
      throw new Error('Unable to generate a temporary share link for this file.');
    }

    return {
      url: data.signedUrl,
      isTemporarySigned: true,
      expiresInMinutes: Math.round(expiresInSeconds / 60),
    };
  }

  // Local demo mode fallback: authenticated in-app preview route (never public storage)
  const fallbackUrl = `${window.location.origin}/documents/${encodeURIComponent(doc.id)}`;
  return {
    url: fallbackUrl,
    isTemporarySigned: false,
    expiresInMinutes: Math.round(expiresInSeconds / 60),
  };
}

export async function fetchShareableFile(
  doc: VaultDocument,
  currentUserId: string,
): Promise<File | null> {
  assertOwnership(doc, currentUserId);

  let sourceUrl = doc.previewUrl;
  if (!sourceUrl && isSupabaseConfigured) {
    const { url } = await getTemporarySignedShareUrl(doc, currentUserId);
    sourceUrl = url;
  }
  if (!sourceUrl) return null;

  try {
    const response = await fetch(sourceUrl);
    if (!response.ok) return null;
    const blob = await response.blob();
    const mimeType = doc.mimeType || blob.type || 'application/octet-stream';
    return new File([blob], doc.fileName, { type: mimeType });
  } catch {
    return null;
  }
}

export function canShareFileNatively(file: File): boolean {
  if (!isWebShareSupported() || typeof navigator.canShare !== 'function') {
    return false;
  }
  try {
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

export async function shareViaNativeSheet(
  doc: VaultDocument,
  currentUserId: string,
  targetHint?: string,
): Promise<ShareResult> {
  assertOwnership(doc, currentUserId);

  const file = await fetchShareableFile(doc, currentUserId);

  if (file && canShareFileNatively(file)) {
    try {
      await navigator.share({
        title: doc.title,
        text: targetHint
          ? `Share "${doc.title}" (${doc.fileType}) to ${targetHint}`
          : `Shared from P.doc: ${doc.title}`,
        files: [file],
      });
      return {
        ok: true,
        mode: 'file',
        message: `Shared "${doc.fileName}" via your device share menu.`,
      };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { ok: true, mode: 'cancelled', message: 'Share cancelled.' };
      }
      throw new Error('Could not open the native file share sheet.');
    }
  }

  // Fallback to sharing a temporary signed link when file sharing isn't supported
  if (isWebShareSupported()) {
    const { url, isTemporarySigned, expiresInMinutes } = await getTemporarySignedShareUrl(
      doc,
      currentUserId,
    );
    try {
      await navigator.share({
        title: doc.title,
        text: isTemporarySigned
          ? `${doc.title} (temporary link expires in ${expiresInMinutes} min)`
          : `${doc.title} — P.doc`,
        url,
      });
      return {
        ok: true,
        mode: 'link',
        message: `Shared link for "${doc.title}".`,
      };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { ok: true, mode: 'cancelled', message: 'Share cancelled.' };
      }
    }
  }

  return {
    ok: false,
    message:
      'Your browser does not support native app sharing. Use "Copy Document Link" instead.',
  };
}

export async function shareToWhatsApp(
  doc: VaultDocument,
  currentUserId: string,
): Promise<ShareResult> {
  assertOwnership(doc, currentUserId);

  // On devices supporting native file sharing (Android/iOS), send the actual PDF/image via the share sheet
  const file = await fetchShareableFile(doc, currentUserId);
  if (file && canShareFileNatively(file)) {
    try {
      await navigator.share({
        title: doc.title,
        text: `${doc.title} (shared from P.doc)`,
        files: [file],
      });
      return {
        ok: true,
        mode: 'file',
        message: `Choose WhatsApp in your share menu to send "${doc.fileName}".`,
      };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { ok: true, mode: 'cancelled', message: 'Share cancelled.' };
      }
    }
  }

  // Desktop / fallback: open WhatsApp with temporary signed link
  const { url, isTemporarySigned, expiresInMinutes } = await getTemporarySignedShareUrl(
    doc,
    currentUserId,
  );
  const messageText = isTemporarySigned
    ? `${doc.title}\nTemporary link (expires in ${expiresInMinutes} min): ${url}`
    : `${doc.title}\n${url}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(messageText)}`;
  window.open(whatsappUrl, '_blank', 'noopener,noreferrer');

  return {
    ok: true,
    mode: 'link',
    message: isTemporarySigned
      ? `Opened WhatsApp with a temporary ${expiresInMinutes}-minute link.`
      : 'Opened WhatsApp with your P.doc document link.',
  };
}

export async function shareToChatGPT(
  doc: VaultDocument,
  currentUserId: string,
): Promise<ShareResult> {
  assertOwnership(doc, currentUserId);

  // On mobile devices with Web Share file support, open native sheet so ChatGPT app can receive the PDF/image directly
  const file = await fetchShareableFile(doc, currentUserId);
  if (file && canShareFileNatively(file)) {
    try {
      await navigator.share({
        title: doc.title,
        text: `Analyze "${doc.title}" (${doc.fileType})`,
        files: [file],
      });
      return {
        ok: true,
        mode: 'file',
        message: `Choose ChatGPT in your share menu to send "${doc.fileName}".`,
      };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { ok: true, mode: 'cancelled', message: 'Share cancelled.' };
      }
    }
  }

  // Desktop fallback: copy prompt + temporary signed URL and open ChatGPT
  const { url, isTemporarySigned, expiresInMinutes } = await getTemporarySignedShareUrl(
    doc,
    currentUserId,
  );
  const promptText = isTemporarySigned
    ? `Please review this document: "${doc.title}" (${doc.fileType}). Temporary link (expires in ${expiresInMinutes} min): ${url}`
    : `Please review this document from P.doc: "${doc.title}" (${doc.fileType}). Link: ${url}`;

  try {
    await navigator.clipboard.writeText(promptText);
  } catch {
    // Ignore clipboard rejection
  }
  window.open('https://chatgpt.com/', '_blank', 'noopener,noreferrer');

  return {
    ok: true,
    mode: 'link',
    message: 'Prompt and link copied. Paste it into ChatGPT (or attach your downloaded file).',
  };
}

export async function copyDocumentShareLink(
  doc: VaultDocument,
  currentUserId: string,
): Promise<ShareResult> {
  assertOwnership(doc, currentUserId);

  const { url, isTemporarySigned, expiresInMinutes } = await getTemporarySignedShareUrl(
    doc,
    currentUserId,
  );

  try {
    await navigator.clipboard.writeText(url);
  } catch {
    // Legacy fallback
    const textarea = document.createElement('textarea');
    textarea.value = url;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
  }

  return {
    ok: true,
    mode: 'link',
    message: isTemporarySigned
      ? `Temporary link copied (expires in ${expiresInMinutes} minutes).`
      : 'Document link copied. Connect Supabase Storage for expiring signed links.',
  };
}
