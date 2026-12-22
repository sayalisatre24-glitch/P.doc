import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Download,
  Edit3,
  FileText,
  HardDrive,
  Lock,
  Share2,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { ConfirmModal } from '../components/ConfirmModal';
import { CategoryBadge, DocumentTypeIcon } from '../components/DocumentBadge';
import { DocumentMenu } from '../components/DocumentMenu';
import { RenameModal } from '../components/RenameModal';
import { ShareModal } from '../components/ShareModal';
import { useToast } from '../context/ToastContext';
import { useVault } from '../context/VaultContext';
import { formatBytes, formatDate, downloadImageAsPdf, isImageDocument } from '../services/vaultService';

export function DocumentPreviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getDocumentById, updateDocument, deleteDocument, downloadDocument } = useVault();
  const { showToast } = useToast();

  const doc = id ? getDocumentById(id) : undefined;

  const [isEditing, setIsEditing] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [editTitle, setEditTitle] = useState(doc?.title ?? '');
  const [editCategory, setEditCategory] = useState<string>(doc?.category ?? '');
  const [editDescription, setEditDescription] = useState(doc?.description ?? '');
  const [editExpiry, setEditExpiry] = useState(doc?.expiryDate ?? '');

  if (!doc) {
    return (
      <AppShell maxWidthClass="max-w-4xl">
        <div className="bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border rounded-lg p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
          <div className="w-12 h-12 rounded-full bg-light-surface-subtle dark:bg-dark-surface-subtle text-light-on-surface-muted dark:text-dark-on-surface-muted flex items-center justify-center">
            <FileText className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Document not found
          </h1>
          <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
            This file may have been removed or the link is no longer valid.
          </p>
          <Link
            to="/documents"
            className="inline-flex items-center gap-gutter-xs px-gutter-lg py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Your Documents</span>
          </Link>
        </div>
      </AppShell>
    );
  }

  const startEditing = () => {
    setEditTitle(doc.title);
    setEditCategory(doc.category);
    setEditDescription(doc.description);
    setEditExpiry(doc.expiryDate ?? '');
    setIsEditing(true);
  };

  const handleSaveEdit = (e: FormEvent) => {
    e.preventDefault();
    if (!editTitle.trim()) return;
    updateDocument(doc.id, {
      title: editTitle.trim(),
      category: editCategory.trim(),
      description: editDescription.trim(),
      expiryDate: editExpiry || undefined,
    });
    setIsEditing(false);
    showToast('Document metadata updated');
  };

  const handleDelete = async () => {
    await deleteDocument(doc.id);
    showToast(`"${doc.title}" deleted`);
    navigate('/documents');
  };

  const isImage = doc.mimeType.startsWith('image/');

  return (
    <AppShell>
      <div className="flex flex-col gap-gutter-lg">
        {/* Top Breadcrumb + Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <Link
            to="/documents"
            className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors self-start"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Your Documents</span>
          </Link>

          <div className="flex flex-wrap items-center gap-gutter-xs">
            <button
              type="button"
              onClick={() => updateDocument(doc.id, { starred: !doc.starred })}
              aria-label={doc.starred ? 'Remove star' : 'Star document'}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border text-light-on-surface dark:text-dark-on-surface font-label text-label-md hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle transition-colors"
            >
              <Star
                className={`w-4 h-4 ${doc.starred ? 'fill-warning text-warning' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">{doc.starred ? 'Starred' : 'Star'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border text-light-on-surface dark:text-dark-on-surface font-label text-label-md hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle transition-colors"
            >
              <Share2 className="w-4 h-4" aria-hidden="true" />
              <span>Share</span>
            </button>
            {isImageDocument(doc) && (
              <button
                type="button"
                onClick={async () => {
                  await downloadImageAsPdf(doc);
                  showToast(`Converted "${doc.title}" to PDF`);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-light-accent-container dark:bg-dark-accent-container text-light-on-accent-container dark:text-dark-on-accent-container font-label text-label-md hover:opacity-90 transition-opacity"
              >
                <FileText className="w-4 h-4" aria-hidden="true" />
                <span>Download PDF</span>
              </button>
            )}
            <button
              type="button"
              onClick={async () => {
                await downloadDocument(doc);
                showToast(`Downloading "${doc.fileName}"`);
              }}
              className="inline-flex items-center gap-1.5 px-gutter-md py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 transition-opacity"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download</span>
            </button>
            <DocumentMenu
              label={`More actions for ${doc.title}`}
              onRename={() => setRenameOpen(true)}
              onDelete={() => setConfirmDeleteOpen(true)}
            />
          </div>
        </div>

        {/* Title Row */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-gutter-md">
          <DocumentTypeIcon fileType={doc.fileType} size="lg" />
          <div className="min-w-0 flex-1 flex flex-col gap-1">
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface break-words">
              {doc.title}
            </h1>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                {doc.fileName}
              </span>
              <CategoryBadge category={doc.category} />
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm">
                <Lock className="w-3 h-3" aria-hidden="true" />
                Encrypted
              </span>
            </div>
          </div>
        </div>

        {/* Preview + Metadata Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Preview Pane */}
          <section className="lg:col-span-8 bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border rounded-lg shadow-sm overflow-hidden">
            <div className="px-gutter-lg py-gutter-md border-b border-light-border dark:border-dark-border flex items-center justify-between">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Secure Preview
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                {doc.fileType} · {formatBytes(doc.sizeBytes)}
              </span>
            </div>

            <div className="p-gutter-lg sm:p-gutter-xl bg-light-surface dark:bg-dark-surface min-h-[420px] flex items-center justify-center">
              {doc.previewUrl && isImage ? (
                <img
                  src={doc.previewUrl}
                  alt={doc.title}
                  className="max-h-[520px] w-auto rounded-md border border-light-border dark:border-dark-border shadow-sm object-contain"
                />
              ) : doc.previewUrl && doc.fileType === 'PDF' ? (
                <iframe
                  title={doc.title}
                  src={doc.previewUrl}
                  className="w-full h-[520px] rounded-md border border-light-border dark:border-dark-border bg-white"
                />
              ) : (
                <div className="w-full max-w-md bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border rounded-md p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
                  <div className="flex items-center justify-between border-b border-light-border dark:border-dark-border pb-gutter-md">
                    <div className="flex items-center gap-gutter-sm">
                      <DocumentTypeIcon fileType={doc.fileType} size="sm" />
                      <div>
                        <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                          {doc.fileName}
                        </p>
                        <p className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                          AES-256-GCM Sealed Preview
                        </p>
                      </div>
                    </div>
                    <Lock className="w-4 h-4 text-success" aria-hidden="true" />
                  </div>

                  {/* Clean Document Wireframe Representation */}
                  <div className="flex flex-col gap-3">
                    <div className="h-3.5 w-2/3 rounded bg-light-surface-subtle dark:bg-dark-surface-subtle" />
                    <div className="h-2.5 w-full rounded bg-light-surface-subtle dark:bg-dark-surface-subtle" />
                    <div className="h-2.5 w-11/12 rounded bg-light-surface-subtle dark:bg-dark-surface-subtle" />
                    <div className="h-2.5 w-4/5 rounded bg-light-surface-subtle dark:bg-dark-surface-subtle" />
                    <div className="h-20 w-full rounded bg-light-surface dark:bg-dark-surface border border-dashed border-light-border-strong dark:border-dark-border-strong flex items-center justify-center my-2">
                      <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                        Connect Supabase Storage for live file stream
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded bg-light-surface-subtle dark:bg-dark-surface-subtle" />
                    <div className="h-2.5 w-3/4 rounded bg-light-surface-subtle dark:bg-dark-surface-subtle" />
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Metadata / Edit Panel */}
          <aside className="lg:col-span-4 bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-lg">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {isEditing ? 'Edit Details' : 'Document Details'}
              </h2>
              {isEditing ? (
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  aria-label="Cancel editing"
                  className="text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startEditing}
                  className="inline-flex items-center gap-1 font-label text-label-md text-light-accent dark:text-dark-accent hover:underline"
                >
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </button>
              )}
            </div>

            {isEditing ? (
              <form onSubmit={handleSaveEdit} className="flex flex-col gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    Title
                  </span>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    required
                    className="w-full px-gutter-md py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border font-body text-body-md focus:border-light-accent focus:ring-2 focus:ring-light-accent/20 focus:outline-none"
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
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    placeholder="e.g. Personal, Work, Travel"
                    className="w-full px-gutter-md py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border font-body text-body-md placeholder:text-light-on-surface-muted dark:placeholder:text-dark-on-surface-muted focus:border-light-accent focus:ring-2 focus:ring-light-accent/20 focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    Expiry Date <span className="text-light-on-surface-muted font-normal">(optional)</span>
                  </span>
                  <input
                    type="date"
                    value={editExpiry}
                    onChange={(e) => setEditExpiry(e.target.value)}
                    className="w-full px-gutter-md py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border font-body text-body-md focus:border-light-accent focus:ring-2 focus:ring-light-accent/20 focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    Description
                  </span>
                  <textarea
                    rows={3}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="w-full px-gutter-md py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border font-body text-body-md focus:border-light-accent focus:ring-2 focus:ring-light-accent/20 focus:outline-none"
                  />
                </label>

                <div className="flex items-center justify-end gap-gutter-xs pt-gutter-xs">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-gutter-md py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border font-label text-label-md"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-gutter-md py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
                  >
                    Save
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    Notes & Description
                  </span>
                  <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                    {doc.description || 'No description added for this document.'}
                  </p>
                </div>

                <dl className="divide-y divide-light-border dark:divide-dark-border border-t border-b border-light-border dark:border-dark-border">
                  <div className="py-3 flex items-center justify-between gap-2">
                    <dt className="flex items-center gap-2 font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      <HardDrive className="w-4 h-4" aria-hidden="true" />
                      <span>File size</span>
                    </dt>
                    <dd className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {formatBytes(doc.sizeBytes)}
                    </dd>
                  </div>
                  <div className="py-3 flex items-center justify-between gap-2">
                    <dt className="flex items-center gap-2 font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      <Calendar className="w-4 h-4" aria-hidden="true" />
                      <span>Uploaded</span>
                    </dt>
                    <dd className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {formatDate(doc.uploadedAt)}
                    </dd>
                  </div>
                  {doc.expiryDate && (
                    <div className="py-3 flex items-center justify-between gap-2">
                      <dt className="flex items-center gap-2 font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                        <Calendar className="w-4 h-4" aria-hidden="true" />
                        <span>Expiry date</span>
                      </dt>
                      <dd className="font-mono text-mono-sm text-warning tabular-nums">
                        {formatDate(doc.expiryDate)}
                      </dd>
                    </div>
                  )}
                  <div className="py-3 flex flex-col gap-1">
                    <dt className="font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      Storage path
                    </dt>
                    <dd className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface break-all">
                      {doc.storagePath}
                    </dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded border border-error/30 text-error hover:bg-error-container/50 font-label text-label-md transition-colors"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>Delete Document</span>
                </button>
              </>
            )}
          </aside>
        </div>
      </div>

      <RenameModal
        doc={doc}
        open={renameOpen}
        onClose={() => setRenameOpen(false)}
      />

      <ShareModal
        doc={doc}
        open={shareOpen}
        onClose={() => setShareOpen(false)}
      />

      <ConfirmModal
        open={confirmDeleteOpen}
        title="Delete document?"
        description={`"${doc.title}" will be permanently removed from your vault. This action cannot be undone.`}
        confirmLabel="Delete permanently"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </AppShell>
  );
}
