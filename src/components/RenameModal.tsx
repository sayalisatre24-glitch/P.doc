import { useEffect, useState, type FormEvent } from 'react';
import { Pencil, X } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { useVault } from '../context/VaultContext';
import type { VaultDocument } from '../types/vault';
import { StatusBanner } from './StatusBanner';

interface RenameModalProps {
  doc: VaultDocument | null;
  open: boolean;
  onClose: () => void;
}

const INVALID_FILENAME_CHARS = /[\\/:*?"<>|]/;

function splitExtension(fileName: string): { base: string; ext: string } {
  const lastDot = fileName.lastIndexOf('.');
  if (lastDot <= 0) return { base: fileName, ext: '' };
  return {
    base: fileName.slice(0, lastDot),
    ext: fileName.slice(lastDot), // includes leading "."
  };
}

export function RenameModal({ doc, open, onClose }: RenameModalProps) {
  const { user, updateDocument } = useVault();
  const { showToast } = useToast();

  const [newName, setNewName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !doc) return;
    setNewName(doc.title);
    setError(null);
    setSaving(false);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, doc, onClose]);

  if (!open || !doc) return null;

  const { ext } = splitExtension(doc.fileName);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user.id || (doc.userId && doc.userId !== user.id)) {
      setError('You do not have permission to rename this document.');
      return;
    }

    // Strip extension if user typed it again so we preserve it cleanly once
    let cleaned = newName.trim();
    if (ext && cleaned.toLowerCase().endsWith(ext.toLowerCase())) {
      cleaned = cleaned.slice(0, -ext.length).trim();
    }

    if (!cleaned) {
      setError('Document name cannot be empty.');
      return;
    }

    if (INVALID_FILENAME_CHARS.test(cleaned)) {
      setError('Avoid using these characters: \\ / : * ? " < > |');
      return;
    }

    const nextFileName = ext ? `${cleaned}${ext}` : cleaned;

    setSaving(true);
    try {
      await updateDocument(doc.id, {
        title: cleaned,
        fileName: nextFileName,
      });
      showToast(`Renamed to "${cleaned}"`);
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to rename document.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-gutter-md bg-light-on-surface/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rename-modal-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md rounded-t-xl sm:rounded-lg bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border p-gutter-lg shadow-xl flex flex-col gap-gutter-md"
      >
        <div className="flex items-start justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-9 h-9 rounded-full bg-light-accent-container dark:bg-dark-accent-container text-soft-blue dark:text-dark-accent flex items-center justify-center shrink-0">
              <Pencil className="w-4 h-4" aria-hidden="true" />
            </div>
            <h2
              id="rename-modal-title"
              className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface"
            >
              Rename Document
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rename modal"
            className="p-1.5 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-gutter-sm px-gutter-md rounded-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border">
          <p className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
            Current name
          </p>
          <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
            {doc.title}
            {ext && (
              <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted ml-1">
                ({ext})
              </span>
            )}
          </p>
        </div>

        {error && (
          <StatusBanner variant="error" message={error} onDismiss={() => setError(null)} />
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              New document name
            </span>
            <div className="flex items-stretch">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Enter new name"
                autoFocus
                className={`flex-1 min-w-0 px-gutter-md py-2.5 bg-light-surface-card dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border font-body text-body-md focus:border-light-accent focus:ring-2 focus:ring-light-accent/20 focus:outline-none ${
                  ext ? 'rounded-l' : 'rounded'
                }`}
              />
              {ext && (
                <span className="inline-flex items-center px-3 rounded-r border border-l-0 border-light-border dark:border-dark-border bg-light-surface-subtle dark:bg-dark-surface-subtle font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted select-none">
                  {ext}
                </span>
              )}
            </div>
          </label>

          <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs border-t border-light-border dark:border-dark-border">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-gutter-md py-2 rounded bg-light-surface-card dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border font-label text-label-md hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-gutter-md py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 transition-opacity disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
