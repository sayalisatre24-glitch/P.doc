import { PDFDocument } from 'pdf-lib';
import { isSupabaseConfigured } from '../lib/supabase';
import { getSignedDownloadUrl } from './vaultService';
import type { VaultDocument } from '../types/vault';

export interface MergeSourceItem {
  id: string;
  source: 'vault' | 'local';
  title: string;
  fileName: string;
  sizeBytes: number;
  vaultDoc?: VaultDocument;
  localFile?: File;
}

export interface MergedPdfResult {
  blob: Blob;
  url: string;
  pageCount: number;
  sizeBytes: number;
  defaultFileName: string;
}

async function resolvePdfBytes(
  item: MergeSourceItem,
  currentUserId: string,
): Promise<ArrayBuffer> {
  if (item.source === 'local' && item.localFile) {
    return item.localFile.arrayBuffer();
  }

  const doc = item.vaultDoc;
  if (!doc) {
    throw new Error(`Document "${item.title}" is missing.`);
  }

  if (!currentUserId || (doc.userId && doc.userId !== currentUserId)) {
    throw new Error(`You do not have permission to merge "${doc.title}".`);
  }

  let sourceUrl = doc.previewUrl;
  if (!sourceUrl && isSupabaseConfigured) {
    sourceUrl = (await getSignedDownloadUrl(doc.storagePath)) ?? undefined;
  }

  if (!sourceUrl) {
    throw new Error(
      `Unable to load PDF bytes for "${doc.title}". Please re-upload it from your device or connect Supabase Storage.`,
    );
  }

  const response = await fetch(sourceUrl);
  if (!response.ok) {
    throw new Error(`Failed to retrieve "${doc.title}" from private storage.`);
  }
  return response.arrayBuffer();
}

export async function getPdfPreviewUrl(
  item: MergeSourceItem,
  currentUserId: string,
): Promise<string> {
  if (item.source === 'local' && item.localFile) {
    return URL.createObjectURL(item.localFile);
  }
  const doc = item.vaultDoc;
  if (!doc) throw new Error('Document not found.');
  if (!currentUserId || (doc.userId && doc.userId !== currentUserId)) {
    throw new Error('You do not have permission to preview this document.');
  }
  if (doc.previewUrl) return doc.previewUrl;
  if (isSupabaseConfigured) {
    const signed = await getSignedDownloadUrl(doc.storagePath);
    if (signed) return signed;
  }
  throw new Error('Preview is unavailable for this file until Supabase Storage is connected.');
}

export async function mergePdfItems(
  items: MergeSourceItem[],
  currentUserId: string,
): Promise<MergedPdfResult> {
  if (items.length < 2) {
    throw new Error('Please select at least two PDF documents to merge.');
  }

  const mergedPdf = await PDFDocument.create();

  for (const item of items) {
    let bytes: ArrayBuffer;
    try {
      bytes = await resolvePdfBytes(item, currentUserId);
    } catch (err) {
      throw err instanceof Error
        ? err
        : new Error(`Could not read "${item.fileName}".`);
    }

    let sourcePdf: PDFDocument;
    try {
      sourcePdf = await PDFDocument.load(bytes, { ignoreEncryption: false });
    } catch {
      throw new Error(
        `"${item.fileName}" could not be loaded. It may be corrupted or password-protected.`,
      );
    }

    const copiedPages = await mergedPdf.copyPages(
      sourcePdf,
      sourcePdf.getPageIndices(),
    );
    copiedPages.forEach((page) => mergedPdf.addPage(page));
  }

  const mergedBytes = await mergedPdf.save();
  const blob = new Blob([mergedBytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);

  return {
    blob,
    url,
    pageCount: mergedPdf.getPageCount(),
    sizeBytes: blob.size,
    defaultFileName: `Merged_Document_${new Date().toISOString().slice(0, 10)}.pdf`,
  };
}
