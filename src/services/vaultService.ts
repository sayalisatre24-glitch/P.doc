import { jsPDF } from 'jspdf';
import { isSupabaseConfigured, STORAGE_BUCKET, supabase } from '../lib/supabase';
import type { UploadDocumentPayload, VaultDocument } from '../types/vault';

export async function uploadDocumentToSupabase(
  userId: string,
  payload: UploadDocumentPayload,
): Promise<{ storagePath: string; signedUrl?: string } | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  const safeName = payload.file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `${userId}/${Date.now()}_${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, payload.file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) throw uploadError;

  const { data: signedData } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(storagePath, 60 * 60);

  return { storagePath, signedUrl: signedData?.signedUrl };
}

export async function getSignedDownloadUrl(storagePath: string): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(storagePath, 120, { download: true });

  if (error) throw error;
  return data.signedUrl;
}

export async function deleteDocumentFromSupabase(storagePath: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  const { error } = await supabase.storage.from(STORAGE_BUCKET).remove([storagePath]);
  if (error) throw error;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(mb >= 10 ? 1 : 2)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function isImageDocument(doc: VaultDocument): boolean {
  return (
    doc.mimeType.startsWith('image/') ||
    doc.fileType === 'JPG' ||
    doc.fileType === 'JPEG' ||
    doc.fileType === 'PNG'
  );
}

export function triggerDocumentDownload(doc: VaultDocument): void {
  const content = doc.previewUrl
    ? null
    : new Blob(
        [
          `P.doc Document Record\n`,
          `Title: ${doc.title}\n`,
          `File: ${doc.fileName}\n`,
          `Category: ${doc.category}\n`,
          `Size: ${formatBytes(doc.sizeBytes)}\n`,
          `Uploaded: ${formatDate(doc.uploadedAt)}\n\n`,
          `${doc.description || 'No description provided.'}\n`,
        ],
        { type: 'text/plain;charset=utf-8' },
      );

  const url = doc.previewUrl ?? (content ? URL.createObjectURL(content) : '');
  if (!url) return;

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = doc.previewUrl ? doc.fileName : `${doc.title.replace(/\s+/g, '_')}_record.txt`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  if (!doc.previewUrl) {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load image for PDF conversion.'));
    img.src = src;
  });
}

export async function downloadImageAsPdf(doc: VaultDocument): Promise<void> {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 40;
  const pdfFileName = `${doc.title.replace(/[^a-zA-Z0-9._-]+/g, '_')}.pdf`;

  let sourceUrl = doc.previewUrl;
  if (!sourceUrl && isSupabaseConfigured) {
    sourceUrl = (await getSignedDownloadUrl(doc.storagePath)) ?? undefined;
  }

  if (sourceUrl) {
    try {
      const img = await loadImageElement(sourceUrl);
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.92);

        const maxW = pageWidth - margin * 2;
        const maxH = pageHeight - margin * 2 - 44;
        const ratio = Math.min(maxW / canvas.width, maxH / canvas.height);
        const renderW = canvas.width * ratio;
        const renderH = canvas.height * ratio;
        const x = (pageWidth - renderW) / 2;

        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(13);
        pdf.text(doc.title, margin, margin);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(9);
        pdf.setTextColor(100, 116, 139);
        pdf.text(`${doc.category}  •  Uploaded ${formatDate(doc.uploadedAt)}`, margin, margin + 16);
        pdf.addImage(dataUrl, 'JPEG', x, margin + 32, renderW, renderH);
        pdf.save(pdfFileName);
        return;
      }
    } catch {
      // Fall through to metadata PDF summary below
    }
  }

  // Fallback PDF export for sample demo image records without a binary previewUrl
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(18);
  pdf.setTextColor(23, 37, 84);
  pdf.text('P.doc', margin, margin + 10);

  pdf.setFontSize(16);
  pdf.setTextColor(30, 41, 59);
  pdf.text(doc.title, margin, margin + 52);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(11);
  pdf.setTextColor(100, 116, 139);
  pdf.text(`Original file: ${doc.fileName}`, margin, margin + 80);
  pdf.text(`File type: ${doc.fileType}`, margin, margin + 98);
  pdf.text(`Category: ${doc.category}`, margin, margin + 116);
  pdf.text(`Size: ${formatBytes(doc.sizeBytes)}`, margin, margin + 134);
  pdf.text(`Uploaded: ${formatDate(doc.uploadedAt)}`, margin, margin + 152);

  if (doc.description) {
    pdf.setTextColor(30, 41, 59);
    const wrapped = pdf.splitTextToSize(doc.description, pageWidth - margin * 2);
    pdf.text(wrapped, margin, margin + 190);
  }

  pdf.setFontSize(9);
  pdf.setTextColor(100, 116, 139);
  pdf.text(
    'Generated by P.doc. Upload an actual image file to embed the full-resolution scan in this PDF.',
    margin,
    pageHeight - margin,
  );

  pdf.save(pdfFileName);
}
