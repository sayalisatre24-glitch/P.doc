import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Download,
  Eye,
  FolderOpen,
  Layers,
  LayoutGrid,
  List,
  Lock,
  Search,
  Share2,
  Star,
  UploadCloud,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { ConfirmModal } from '../components/ConfirmModal';
import { CategoryBadge, DocumentTypeIcon } from '../components/DocumentBadge';
import { DocumentMenu } from '../components/DocumentMenu';
import { RenameModal } from '../components/RenameModal';
import { ShareModal } from '../components/ShareModal';
import { useToast } from '../context/ToastContext';
import { useVault } from '../context/VaultContext';
import { formatBytes, formatDate } from '../services/vaultService';
import type { VaultDocument } from '../types/vault';

type SortOption = 'newest' | 'oldest' | 'name' | 'size';

export function MyDocumentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category');

  const { documents, deleteDocument, downloadDocument, updateDocument } = useVault();
  const { showToast } = useToast();

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    documents.forEach((doc) => {
      const cat = doc.category.trim();
      if (cat) set.add(cat);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [documents]);

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory || 'All');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [pendingDelete, setPendingDelete] = useState<VaultDocument | null>(null);
  const [shareTarget, setShareTarget] = useState<VaultDocument | null>(null);
  const [renameTarget, setRenameTarget] = useState<VaultDocument | null>(null);

  useEffect(() => {
    const param = searchParams.get('category');
    if (param) {
      setSelectedCategory(param);
    }
  }, [searchParams]);

  const handleCategorySelect = (category: string) => {
    setSelectedCategory(category);
    if (category === 'All') {
      setSearchParams({});
    } else {
      setSearchParams({ category });
    }
  };

  const filteredDocuments = useMemo(() => {
    const q = query.trim().toLowerCase();
    return documents
      .filter((doc) => {
        const matchesCat = selectedCategory === 'All' || doc.category === selectedCategory;
        const matchesQuery =
          !q ||
          doc.title.toLowerCase().includes(q) ||
          doc.fileName.toLowerCase().includes(q) ||
          doc.category.toLowerCase().includes(q) ||
          doc.description.toLowerCase().includes(q);
        return matchesCat && matchesQuery;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') return new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime();
        if (sortBy === 'oldest') return new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime();
        if (sortBy === 'name') return a.title.localeCompare(b.title);
        return b.sizeBytes - a.sizeBytes;
      });
  }, [documents, query, selectedCategory, sortBy]);

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    try {
      await deleteDocument(pendingDelete.id);
      showToast(`"${pendingDelete.title}" removed from vault`);
    } catch {
      showToast('Could not delete document', 'error');
    } finally {
      setPendingDelete(null);
    }
  };

  const handleDownload = async (doc: VaultDocument) => {
    try {
      await downloadDocument(doc);
      showToast(`Downloading "${doc.fileName}"`);
    } catch {
      showToast('Download failed', 'error');
    }
  };

  return (
    <AppShell>
      <div className="flex flex-col gap-gutter-xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Your Documents
            </h1>
            <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Search, preview, and download your uploaded files.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm self-start sm:self-auto">
            <Link
              to="/merge"
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded bg-light-surface-card dark:bg-dark-surface-card text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border hover:border-light-accent dark:hover:border-dark-accent font-label text-label-md transition-colors"
            >
              <Layers className="w-4 h-4 text-soft-blue dark:text-dark-accent" aria-hidden="true" />
              <span>Merge PDFs</span>
            </Link>
            <Link
              to="/upload"
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 transition-opacity"
            >
              <UploadCloud className="w-4 h-4" aria-hidden="true" />
              <span>Upload Documents</span>
            </Link>
          </div>
        </div>

        {/* Search + Sort + View Controls */}
        <section className="bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border rounded-lg p-gutter-md sm:p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="flex flex-col md:flex-row gap-gutter-md">
            <label className="relative flex-1">
              <Search
                className="w-4 h-4 text-light-on-surface-muted dark:text-dark-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by title, filename, category, or notes..."
                className="w-full pl-10 pr-gutter-md py-2.5 rounded bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border font-body text-body-md placeholder:text-light-on-surface-muted dark:placeholder:text-dark-on-surface-muted focus:border-light-accent focus:ring-2 focus:ring-light-accent/20 focus:outline-none"
              />
            </label>

            <div className="flex items-center gap-gutter-sm">
              <select
                aria-label="Sort documents"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="px-gutter-md py-2.5 rounded bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border font-body text-body-md focus:border-light-accent focus:ring-2 focus:ring-light-accent/20 focus:outline-none"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="name">Title A–Z</option>
                <option value="size">Largest size</option>
              </select>

              <div className="inline-flex rounded border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="List view"
                  aria-pressed={viewMode === 'list'}
                  className={
                    viewMode === 'list'
                      ? 'p-2 rounded-sm bg-light-surface-card dark:bg-dark-surface-card text-light-on-surface dark:text-dark-on-surface shadow-sm'
                      : 'p-2 rounded-sm text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }
                >
                  <List className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  aria-pressed={viewMode === 'grid'}
                  className={
                    viewMode === 'grid'
                      ? 'p-2 rounded-sm bg-light-surface-card dark:bg-dark-surface-card text-light-on-surface dark:text-dark-on-surface shadow-sm'
                      : 'p-2 rounded-sm text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }
                >
                  <LayoutGrid className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Categories Filter Strip (only user-created categories) */}
          {availableCategories.length > 0 && (
            <div id="categories" className="flex flex-wrap items-center gap-gutter-xs pt-gutter-xs">
              <button
                type="button"
                onClick={() => handleCategorySelect('All')}
                className={
                  selectedCategory === 'All'
                    ? 'px-3 py-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm'
                    : 'px-3 py-1.5 rounded-full bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface font-label text-label-sm transition-colors'
                }
              >
                All ({documents.length})
              </button>
              {availableCategories.map((category) => {
                const count = documents.filter((d) => d.category.trim() === category).length;
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => handleCategorySelect(category)}
                    className={
                      active
                        ? 'px-3 py-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm'
                        : 'px-3 py-1.5 rounded-full bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface font-label text-label-sm transition-colors'
                    }
                  >
                    {category} ({count})
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Document Results */}
        {documents.length === 0 ? (
          <div className="bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border rounded-lg p-gutter-xl sm:p-12 shadow-sm text-center flex flex-col items-center gap-gutter-md">
            <div className="w-14 h-14 rounded-full bg-light-accent-container dark:bg-dark-accent-container text-soft-blue dark:text-dark-accent flex items-center justify-center">
              <FolderOpen className="w-7 h-7" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-gutter-xs max-w-md">
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                No documents yet
              </h2>
              <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                Uploaded PDFs and images will appear here once you add your first document.
              </p>
            </div>
            <Link
              to="/upload"
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-3 mt-1 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 transition-opacity"
            >
              <UploadCloud className="w-4 h-4" aria-hidden="true" />
              <span>Upload Your First Document</span>
            </Link>
          </div>
        ) : filteredDocuments.length === 0 ? (
          <div className="bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border rounded-lg p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
            <div className="w-12 h-12 rounded-full bg-light-surface-subtle dark:bg-dark-surface-subtle text-light-on-surface-muted dark:text-dark-on-surface-muted flex items-center justify-center">
              <FolderOpen className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                No documents match your filter
              </h2>
              <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                Try clearing your search or upload a new encrypted file to this category.
              </p>
            </div>
            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  handleCategorySelect('All');
                }}
                className="px-gutter-md py-2 rounded bg-light-surface-card dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface dark:text-dark-on-surface font-label text-label-md hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle transition-colors"
              >
                Reset filters
              </button>
              <Link
                to="/upload"
                className="px-gutter-md py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 transition-opacity"
              >
                Upload Document
              </Link>
            </div>
          </div>
        ) : viewMode === 'list' ? (
          <div className="bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border rounded-lg shadow-sm divide-y divide-light-border dark:divide-dark-border overflow-hidden">
            {filteredDocuments.map((doc) => (
              <div
                key={doc.id}
                className="p-gutter-md sm:px-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md hover:bg-light-surface/70 dark:hover:bg-dark-surface/70 transition-colors"
              >
                <Link to={`/documents/${doc.id}`} className="flex items-center gap-gutter-md min-w-0 flex-1">
                  <DocumentTypeIcon fileType={doc.fileType} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-gutter-xs">
                      <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                        {doc.title}
                      </p>
                      <Lock
                        className="w-3.5 h-3.5 text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted truncate tabular-nums">
                      {doc.fileType} · {formatBytes(doc.sizeBytes)} · Uploaded {formatDate(doc.uploadedAt)}
                    </p>
                  </div>
                </Link>

                <div className="flex items-center justify-between sm:justify-end gap-gutter-sm shrink-0">
                  <CategoryBadge category={doc.category} />

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateDocument(doc.id, { starred: !doc.starred })}
                      aria-label={doc.starred ? 'Remove star' : 'Star document'}
                      className="p-2 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle transition-colors"
                    >
                      <Star
                        className={`w-4 h-4 ${doc.starred ? 'fill-warning text-warning' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                    <Link
                      to={`/documents/${doc.id}`}
                      aria-label={`Preview ${doc.title}`}
                      className="p-2 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle transition-colors"
                    >
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDownload(doc)}
                      aria-label={`Download ${doc.title}`}
                      className="p-2 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle transition-colors"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShareTarget(doc)}
                      aria-label={`Share ${doc.title}`}
                      className="p-2 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-accent dark:hover:text-dark-accent hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle transition-colors"
                    >
                      <Share2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <DocumentMenu
                      label={`More actions for ${doc.title}`}
                      onRename={() => setRenameTarget(doc)}
                      onDelete={() => setPendingDelete(doc)}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
            {filteredDocuments.map((doc) => (
              <div
                key={doc.id}
                className="bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md hover:border-light-accent dark:hover:border-dark-accent transition-colors"
              >
                <div className="flex items-start justify-between gap-gutter-sm">
                  <DocumentTypeIcon fileType={doc.fileType} size="lg" />
                  <button
                    type="button"
                    onClick={() => updateDocument(doc.id, { starred: !doc.starred })}
                    aria-label={doc.starred ? 'Remove star' : 'Star document'}
                    className="p-1.5 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle"
                  >
                    <Star
                      className={`w-4 h-4 ${doc.starred ? 'fill-warning text-warning' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <Link to={`/documents/${doc.id}`} className="flex flex-col gap-gutter-xs flex-1">
                  <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface line-clamp-1">
                    {doc.title}
                  </h2>
                  <p className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                    {doc.fileType} · {formatBytes(doc.sizeBytes)} · {formatDate(doc.uploadedAt)}
                  </p>
                  <div className="pt-gutter-xs">
                    <CategoryBadge category={doc.category} />
                  </div>
                </Link>

                <div className="flex items-center justify-between pt-gutter-sm border-t border-light-border dark:border-dark-border">
                  <Link
                    to={`/documents/${doc.id}`}
                    className="inline-flex items-center gap-1.5 font-label text-label-md text-light-accent dark:text-dark-accent hover:underline"
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Preview</span>
                  </Link>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleDownload(doc)}
                      aria-label={`Download ${doc.title}`}
                      className="p-1.5 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShareTarget(doc)}
                      aria-label={`Share ${doc.title}`}
                      className="p-1.5 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-accent dark:hover:text-dark-accent hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle"
                    >
                      <Share2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <DocumentMenu
                      label={`More actions for ${doc.title}`}
                      onRename={() => setRenameTarget(doc)}
                      onDelete={() => setPendingDelete(doc)}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <RenameModal
        doc={renameTarget}
        open={Boolean(renameTarget)}
        onClose={() => setRenameTarget(null)}
      />

      <ShareModal
        doc={shareTarget}
        open={Boolean(shareTarget)}
        onClose={() => setShareTarget(null)}
      />

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="Delete document?"
        description={
          pendingDelete
            ? `"${pendingDelete.title}" will be permanently removed from your vault. This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete document"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </AppShell>
  );
}
