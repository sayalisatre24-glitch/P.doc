import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  Eye,
  FilePlus2,
  FileText,
  GripVertical,
  Layers,
  Loader2,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { StatusBanner } from '../components/StatusBanner';
import { useToast } from '../context/ToastContext';
import { useVault } from '../context/VaultContext';
import {
  getPdfPreviewUrl,
  mergePdfItems,
  type MergedPdfResult,
  type MergeSourceItem,
} from '../services/pdfMergeService';
import { formatBytes, formatDate } from '../services/vaultService';
import type { VaultDocument } from '../types/vault';

export function MergePdfsPage() {
  const { user, documents, addDocument } = useVault();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedItems, setSelectedItems] = useState<MergeSourceItem[]>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [merging, setMerging] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedDocId, setSavedDocId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mergedResult, setMergedResult] = useState<MergedPdfResult | null>(null);
  const [customFileName, setCustomFileName] = useState('');
  const [previewModal, setPreviewModal] = useState<{ title: string; url: string; ephemeral?: boolean } | null>(null);

  const vaultPdfs = useMemo(
    () =>
      documents.filter(
        (doc) =>
          doc.fileType === 'PDF' || doc.mimeType === 'application/pdf',
      ),
    [documents],
  );

  useEffect(() => {
    return () => {
      if (mergedResult?.url) URL.revokeObjectURL(mergedResult.url);
    };
  }, [mergedResult]);

  const closePreview = () => {
    if (previewModal?.ephemeral) {
      URL.revokeObjectURL(previewModal.url);
    }
    setPreviewModal(null);
  };

  const toggleVaultPdf = (doc: VaultDocument) => {
    setError(null);
    setMergedResult(null);
    setSavedDocId(null);

    setSelectedItems((prev) => {
      const exists = prev.some((item) => item.id === `vault-${doc.id}`);
      if (exists) {
        return prev.filter((item) => item.id !== `vault-${doc.id}`);
      }
      return [
        ...prev,
        {
          id: `vault-${doc.id}`,
          source: 'vault',
          title: doc.title,
          fileName: doc.fileName,
          sizeBytes: doc.sizeBytes,
          vaultDoc: doc,
        },
      ];
    });
  };

  const handleLocalFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    setMergedResult(null);
    setSavedDocId(null);

    const added: MergeSourceItem[] = [];
    const rejected: string[] = [];

    Array.from(fileList).forEach((file) => {
      const isPdf =
        file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      if (!isPdf) {
        rejected.push(file.name);
        return;
      }
      added.push({
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        source: 'local',
        title: file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' '),
        fileName: file.name,
        sizeBytes: file.size,
        localFile: file,
      });
    });

    if (rejected.length > 0) {
      setError(`Only PDF files can be merged. Skipped: ${rejected.join(', ')}`);
    }

    if (added.length > 0) {
      setSelectedItems((prev) => [...prev, ...added]);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeItem = (id: string) => {
    setMergedResult(null);
    setSavedDocId(null);
    setSelectedItems((prev) => prev.filter((item) => item.id !== id));
  };

  const moveItem = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= selectedItems.length || fromIndex === toIndex) return;
    setSelectedItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const handlePreviewItem = async (item: MergeSourceItem) => {
    setError(null);
    try {
      const url = await getPdfPreviewUrl(item, user.id);
      setPreviewModal({
        title: item.title,
        url,
        ephemeral: item.source === 'local',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to preview PDF.');
    }
  };

  const handleMerge = async () => {
    setError(null);
    setSavedDocId(null);
    if (selectedItems.length < 2) {
      setError('Select at least two PDF documents to merge.');
      return;
    }

    setMerging(true);
    try {
      const result = await mergePdfItems(selectedItems, user.id);
      setMergedResult(result);
      setCustomFileName(result.defaultFileName.replace(/\.pdf$/i, ''));
      showToast(`Merged ${selectedItems.length} PDFs (${result.pageCount} pages)`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to merge PDFs.');
    } finally {
      setMerging(false);
    }
  };

  const resolvedOutputName = () => {
    const cleaned = customFileName
      .trim()
      .replace(/[\\/:*?"<>|]/g, '')
      .replace(/\.pdf$/i, '');
    return `${cleaned || 'Merged_Document'}.pdf`;
  };

  const handleDownloadMerged = () => {
    if (!mergedResult) return;
    const anchor = document.createElement('a');
    anchor.href = mergedResult.url;
    anchor.download = resolvedOutputName();
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    showToast(`Downloading "${resolvedOutputName()}"`);
  };

  const handleSaveToPdoc = async () => {
    if (!mergedResult || saving || savedDocId) return;
    setError(null);
    setSaving(true);
    try {
      const finalFileName = resolvedOutputName();
      const title = finalFileName.replace(/\.pdf$/i, '');
      const file = new File([mergedResult.blob], finalFileName, {
        type: 'application/pdf',
      });
      const saved = await addDocument({
        file,
        title,
        category: '',
        description: `Merged from ${selectedItems.length} PDFs (${mergedResult.pageCount} pages).`,
      });
      setSavedDocId(saved.id);
      showToast(`"${title}" saved to Your Documents`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save merged PDF.');
    } finally {
      setSaving(false);
    }
  };

  const resetAll = () => {
    if (mergedResult?.url) URL.revokeObjectURL(mergedResult.url);
    setMergedResult(null);
    setSelectedItems([]);
    setSavedDocId(null);
    setError(null);
    setCustomFileName('');
  };

  return (
    <AppShell maxWidthClass="max-w-5xl">
      <div className="flex flex-col gap-gutter-xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Merge PDFs
            </h1>
            <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Combine two or more PDF documents into a single file in your preferred order.
            </p>
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded bg-light-surface-card dark:bg-dark-surface-card text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border hover:border-light-accent dark:hover:border-dark-accent font-label text-label-md transition-colors self-start sm:self-auto"
          >
            <FilePlus2 className="w-4 h-4 text-soft-blue dark:text-dark-accent" aria-hidden="true" />
            <span>Add PDFs from Device</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            multiple
            className="hidden"
            onChange={(e) => handleLocalFiles(e.target.files)}
          />
        </div>

        {error && (
          <StatusBanner variant="error" message={error} onDismiss={() => setError(null)} />
        )}

        {/* Merged Result Screen */}
        {mergedResult ? (
          <section className="bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border rounded-lg p-gutter-lg sm:p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
            <div className="flex items-start gap-gutter-md">
              <div className="w-12 h-12 rounded-full bg-success-container text-on-success-container flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  PDF Merged Successfully
                </h2>
                <p className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                  {mergedResult.pageCount} {mergedResult.pageCount === 1 ? 'page' : 'pages'} ·{' '}
                  {formatBytes(mergedResult.sizeBytes)}
                </p>
              </div>
            </div>

            <label className="flex flex-col gap-gutter-xs max-w-md">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Merged PDF filename
              </span>
              <div className="flex items-stretch">
                <input
                  type="text"
                  value={customFileName}
                  onChange={(e) => setCustomFileName(e.target.value)}
                  placeholder="Merged_Document"
                  className="flex-1 min-w-0 px-gutter-md py-2.5 rounded-l bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border font-body text-body-md focus:border-light-accent focus:ring-2 focus:ring-light-accent/20 focus:outline-none"
                />
                <span className="inline-flex items-center px-3 rounded-r border border-l-0 border-light-border dark:border-dark-border bg-light-surface-subtle dark:bg-dark-surface-subtle font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  .pdf
                </span>
              </div>
            </label>

            <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-sm border-t border-light-border dark:border-dark-border">
              <button
                type="button"
                onClick={handleDownloadMerged}
                className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 transition-opacity"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download PDF</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setPreviewModal({
                    title: resolvedOutputName(),
                    url: mergedResult.url,
                    ephemeral: false,
                  })
                }
                className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-2.5 rounded bg-light-surface-card dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border font-label text-label-md hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle transition-colors"
              >
                <Eye className="w-4 h-4" aria-hidden="true" />
                <span>Preview PDF</span>
              </button>

              {savedDocId ? (
                <button
                  type="button"
                  onClick={() => navigate(`/documents/${savedDocId}`)}
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-2.5 rounded bg-success-container text-on-success-container font-label text-label-md"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Saved — View in P.doc</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveToPdoc}
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-2.5 rounded bg-light-accent-container dark:bg-dark-accent-container text-light-on-accent-container dark:text-dark-on-accent-container font-label text-label-md hover:opacity-90 transition-opacity disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>{saving ? 'Saving...' : 'Save to P.doc'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={resetAll}
                className="ml-auto font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface"
              >
                Merge more PDFs
              </button>
            </div>
          </section>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
            {/* Step 1: Select existing PDFs from Your Documents */}
            <section className="lg:col-span-6 bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border rounded-lg shadow-sm overflow-hidden">
              <div className="p-gutter-lg border-b border-light-border dark:border-dark-border flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                    Your PDF Documents
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    Select existing PDFs or add files from your device.
                  </p>
                </div>
                <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                  {vaultPdfs.length} PDF{vaultPdfs.length === 1 ? '' : 's'}
                </span>
              </div>

              {vaultPdfs.length === 0 ? (
                <div className="p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
                  <FileText className="w-8 h-8 text-light-on-surface-muted dark:text-dark-on-surface-muted" aria-hidden="true" />
                  <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    No PDFs in Your Documents yet. You can add PDFs from your device above or{' '}
                    <Link to="/upload" className="text-light-accent dark:text-dark-accent hover:underline">
                      upload documents
                    </Link>
                    .
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-light-border dark:divide-dark-border max-h-[420px] overflow-y-auto">
                  {vaultPdfs.map((doc) => {
                    const checked = selectedItems.some((item) => item.id === `vault-${doc.id}`);
                    return (
                      <label
                        key={doc.id}
                        className={`p-gutter-md flex items-center gap-gutter-md cursor-pointer transition-colors ${
                          checked
                            ? 'bg-light-primary-container/50 dark:bg-dark-primary-container/40'
                            : 'hover:bg-light-surface dark:hover:bg-dark-surface'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleVaultPdf(doc)}
                          className="w-4 h-4 rounded border-light-border-strong text-soft-blue focus:ring-soft-blue"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                            {doc.title}
                          </p>
                          <p className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted truncate tabular-nums">
                            {formatBytes(doc.sizeBytes)} · {formatDate(doc.uploadedAt)}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Step 2: Reorder & Merge Queue */}
            <section className="lg:col-span-6 bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border rounded-lg shadow-sm overflow-hidden flex flex-col">
              <div className="p-gutter-lg border-b border-light-border dark:border-dark-border flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                    Merge Order
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    Drag or use arrows to arrange final page order.
                  </p>
                </div>
                <span className="font-mono text-mono-sm text-soft-blue dark:text-dark-accent tabular-nums">
                  {selectedItems.length} selected
                </span>
              </div>

              {selectedItems.length === 0 ? (
                <div className="p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
                  <Layers className="w-8 h-8 text-light-on-surface-muted dark:text-dark-on-surface-muted" aria-hidden="true" />
                  <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    Select at least 2 PDF files to begin merging.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-light-border dark:divide-dark-border max-h-[420px] overflow-y-auto">
                  {selectedItems.map((item, idx) => (
                    <li
                      key={item.id}
                      draggable
                      onDragStart={() => setDragIndex(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragIndex !== null) moveItem(dragIndex, idx);
                        setDragIndex(null);
                      }}
                      onDragEnd={() => setDragIndex(null)}
                      className={`p-gutter-md flex items-center gap-gutter-sm ${
                        dragIndex === idx ? 'opacity-50 bg-light-surface-subtle dark:bg-dark-surface-subtle' : ''
                      }`}
                    >
                      <span
                        className="text-light-on-surface-muted dark:text-dark-on-surface-muted cursor-grab active:cursor-grabbing shrink-0"
                        aria-hidden="true"
                      >
                        <GripVertical className="w-4 h-4" />
                      </span>
                      <span className="w-6 h-6 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-mono text-[11px] flex items-center justify-center shrink-0 tabular-nums">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                          {item.title}
                        </p>
                        <p className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted truncate tabular-nums">
                          {formatBytes(item.sizeBytes)} · {item.source === 'local' ? 'Device' : 'P.doc'}
                        </p>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handlePreviewItem(item)}
                          aria-label={`Preview ${item.title}`}
                          className="p-1.5 rounded text-light-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle"
                        >
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveItem(idx, idx - 1)}
                          aria-label={`Move ${item.title} up`}
                          className="p-1.5 rounded text-light-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle disabled:opacity-30"
                        >
                          <ArrowUp className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === selectedItems.length - 1}
                          onClick={() => moveItem(idx, idx + 1)}
                          aria-label={`Move ${item.title} down`}
                          className="p-1.5 rounded text-light-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle disabled:opacity-30"
                        >
                          <ArrowDown className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          aria-label={`Remove ${item.title}`}
                          className="p-1.5 rounded text-light-on-surface-muted hover:text-error hover:bg-error-container/50"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <div className="p-gutter-lg border-t border-light-border dark:border-dark-border flex items-center justify-between gap-gutter-md">
                <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  {selectedItems.length < 2
                    ? `Add ${2 - selectedItems.length} more PDF${2 - selectedItems.length === 1 ? '' : 's'}`
                    : 'Ready to merge'}
                </span>
                <button
                  type="button"
                  disabled={selectedItems.length < 2 || merging}
                  onClick={handleMerge}
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 transition-opacity disabled:opacity-50"
                >
                  {merging ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Merging...</span>
                    </>
                  ) : (
                    <>
                      <Layers className="w-4 h-4" aria-hidden="true" />
                      <span>Merge PDFs</span>
                    </>
                  )}
                </button>
              </div>
            </section>
          </div>
        )}
      </div>

      {/* Preview Modal */}
      {previewModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-light-on-surface/60 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={closePreview}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl h-[85vh] rounded-lg bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border shadow-xl flex flex-col overflow-hidden"
          >
            <div className="px-gutter-lg py-gutter-md border-b border-light-border dark:border-dark-border flex items-center justify-between gap-2">
              <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                {previewModal.title}
              </h3>
              <button
                type="button"
                onClick={closePreview}
                aria-label="Close preview"
                className="p-1.5 rounded text-light-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <iframe
              title={previewModal.title}
              src={previewModal.url}
              className="flex-1 w-full bg-white"
            />
          </div>
        </div>
      )}
    </AppShell>
  );
}
