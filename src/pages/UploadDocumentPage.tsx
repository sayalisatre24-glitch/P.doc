import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { FileCheck, Folder, Lock, UploadCloud, X } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { StatusBanner } from '../components/StatusBanner';
import { useToast } from '../context/ToastContext';
import { useVault } from '../context/VaultContext';
import { formatBytes } from '../services/vaultService';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

export function UploadDocumentPage() {
  const { addDocument } = useVault();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      setBanner({
        type: 'error',
        message: 'Unsupported file type. Please choose a JPG, JPEG, PNG, or PDF file.',
      });
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setBanner({
        type: 'error',
        message: 'File exceeds the 25 MB limit. Please choose a smaller document.',
      });
      return;
    }

    setBanner(null);
    setSelectedFile(file);
    setTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '));
    setProgress(0);
  };

  const clearSelectedFile = () => {
    setSelectedFile(null);
    setProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setBanner({ type: 'error', message: 'Please choose an image or PDF file to upload.' });
      return;
    }
    if (!title.trim()) {
      setBanner({ type: 'error', message: 'Please enter a document name before uploading.' });
      return;
    }

    setBanner(null);
    setUploading(true);
    setProgress(0);

    try {
      for (const pct of [25, 55, 85]) {
        await new Promise((res) => window.setTimeout(res, 110));
        setProgress(pct);
      }

      await addDocument({
        file: selectedFile,
        title: title.trim(),
        category: category.trim(),
        description,
      });

      setProgress(100);
      setBanner({
        type: 'success',
        message: `"${title.trim()}" saved to your documents.`,
      });
      showToast('Document uploaded successfully');
      setSelectedFile(null);
      setTitle('');
      setCategory('');
      setDescription('');
      setProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Upload failed. Please try again.',
      });
      setProgress(0);
    } finally {
      setUploading(false);
    }
  };

  const selectedMeta = selectedFile
    ? `${selectedFile.name.split('.').pop()?.toUpperCase() || 'FILE'} · ${formatBytes(selectedFile.size)} · Ready to upload`
    : '';

  return (
    <AppShell maxWidthClass="max-w-4xl">
      <div className="flex flex-col gap-gutter-xs mb-gutter-xl">
        <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
          Upload Documents
        </h1>
        <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted text-balance">
          Upload images or PDF files to save them in your personal P.doc storage.
        </p>
      </div>

      {banner && (
        <StatusBanner
          variant={banner.type}
          message={banner.message}
          actionLabel={banner.type === 'success' ? 'View in Your Documents' : undefined}
          actionTo={banner.type === 'success' ? '/documents' : undefined}
          onDismiss={() => setBanner(null)}
          className="mb-gutter-lg"
        />
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border rounded-lg p-gutter-lg sm:p-gutter-xl shadow-sm flex flex-col gap-gutter-lg"
      >
        {/* Drag and Drop Zone */}
        <div
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-md border-2 border-dashed bg-light-surface dark:bg-dark-surface p-gutter-xl text-center flex flex-col items-center justify-center gap-gutter-md transition-colors duration-state-change cursor-pointer ${
            isDragging
              ? 'border-light-accent dark:border-dark-accent'
              : 'border-light-border-strong dark:border-dark-border-strong hover:border-light-accent dark:hover:border-dark-accent'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.pdf"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          <div className="w-12 h-12 rounded-full bg-light-accent-container dark:bg-dark-accent-container text-light-on-accent-container dark:text-dark-on-accent-container flex items-center justify-center">
            <UploadCloud className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface text-balance">
              Drag and drop your document here
            </p>
            <p className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Supports JPG, JPEG, PNG, and PDF up to 25 MB
            </p>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded bg-light-surface-card dark:bg-dark-surface-card text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border font-label text-label-md hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle transition-colors"
          >
            <Folder className="w-4 h-4" aria-hidden="true" />
            <span>Browse Files</span>
          </button>
        </div>

        {/* Selected File Preview + Progress Bar (only shown after user chooses a real file) */}
        {selectedFile && (
          <div className="p-gutter-md rounded-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-md min-w-0">
                <div className="w-10 h-10 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0">
                  <FileCheck className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                    {selectedFile.name}
                  </p>
                  <p className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                    {selectedMeta}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-gutter-sm shrink-0">
                <span className="font-mono text-mono-sm text-light-on-accent-container dark:text-dark-accent tabular-nums">
                  {progress}%
                </span>
                {!uploading && (
                  <button
                    type="button"
                    onClick={clearSelectedFile}
                    aria-label="Remove selected file"
                    className="p-1 rounded text-light-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
            <div className="w-full h-2 rounded-full bg-light-surface-subtle dark:bg-dark-surface-subtle overflow-hidden">
              <div
                className="h-full rounded-full bg-light-accent dark:bg-dark-accent transition-all duration-surface-enter"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Metadata Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Document name
            </span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Passport Scan"
              required
              className="w-full px-gutter-md py-2.5 rounded bg-light-surface-card dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border font-body text-body-md focus:border-light-accent focus:ring-2 focus:ring-light-accent/20 focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Category{' '}
              <span className="text-light-on-surface-muted dark:text-dark-on-surface-muted font-normal">
                (optional)
              </span>
            </span>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g. Personal, Work, Travel"
              className="w-full px-gutter-md py-2.5 rounded bg-light-surface-card dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border font-body text-body-md placeholder:text-light-on-surface-muted dark:placeholder:text-dark-on-surface-muted focus:border-light-accent focus:ring-2 focus:ring-light-accent/20 focus:outline-none"
            />
          </label>
        </div>

        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
            Description{' '}
            <span className="text-light-on-surface-muted dark:text-dark-on-surface-muted font-normal">
              (optional)
            </span>
          </span>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add renewal dates, policy numbers, or notes for future reference..."
            className="w-full px-gutter-md py-2.5 rounded bg-light-surface-card dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border font-body text-body-md placeholder:text-light-on-surface-muted dark:placeholder:text-dark-on-surface-muted focus:border-light-accent focus:ring-2 focus:ring-light-accent/20 focus:outline-none"
          />
        </label>

        <div className="flex items-center justify-end gap-gutter-md pt-gutter-sm border-t border-light-border dark:border-dark-border">
          <Link
            to="/dashboard"
            className="px-gutter-md py-2.5 rounded bg-light-surface-card dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border font-label text-label-lg hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={uploading}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 transition-opacity disabled:opacity-60"
          >
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>{uploading ? 'Uploading...' : 'Upload Document'}</span>
          </button>
        </div>
      </form>
    </AppShell>
  );
}
