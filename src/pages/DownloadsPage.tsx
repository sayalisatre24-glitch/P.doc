import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, FileDown, FolderOpen, Search } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { CategoryBadge, DocumentTypeIcon } from '../components/DocumentBadge';
import { useToast } from '../context/ToastContext';
import { useVault } from '../context/VaultContext';
import {
  downloadImageAsPdf,
  formatBytes,
  formatDate,
  isImageDocument,
} from '../services/vaultService';
import type { VaultDocument } from '../types/vault';

type DownloadFilter = 'all' | 'pdf' | 'images';

export function DownloadsPage() {
  const { documents, downloadDocument } = useVault();
  const { showToast } = useToast();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<DownloadFilter>('all');
  const [convertingId, setConvertingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return documents.filter((doc) => {
      const isImg = isImageDocument(doc);
      const matchesFilter =
        filter === 'all' || (filter === 'images' ? isImg : !isImg);
      const matchesQuery =
        !q ||
        doc.title.toLowerCase().includes(q) ||
        doc.fileName.toLowerCase().includes(q) ||
        doc.category.toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [documents, query, filter]);

  const handleDownloadOriginal = async (doc: VaultDocument) => {
    try {
      await downloadDocument(doc);
      showToast(`Downloading "${doc.fileName}"`);
    } catch {
      showToast('Could not download file', 'error');
    }
  };

  const handleConvertToPdf = async (doc: VaultDocument) => {
    setConvertingId(doc.id);
    try {
      await downloadImageAsPdf(doc);
      showToast(`Converted "${doc.title}" to PDF`);
    } catch {
      showToast('PDF conversion failed', 'error');
    } finally {
      setConvertingId(null);
    }
  };

  const imageCount = documents.filter(isImageDocument).length;
  const pdfCount = documents.length - imageCount;

  return (
    <AppShell>
      <div className="flex flex-col gap-gutter-xl">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Downloads
          </h1>
          <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
            Download your original files or convert image documents to PDF.
          </p>
        </div>

        {/* Search + Filter */}
        <section className="bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border rounded-lg p-gutter-md sm:p-gutter-lg shadow-sm flex flex-col sm:flex-row sm:items-center gap-gutter-md">
          <label className="relative flex-1">
            <Search
              className="w-4 h-4 text-light-on-surface-muted dark:text-dark-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search documents to download..."
              className="w-full pl-10 pr-gutter-md py-2.5 rounded bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border font-body text-body-md placeholder:text-light-on-surface-muted dark:placeholder:text-dark-on-surface-muted focus:border-light-accent focus:ring-2 focus:ring-light-accent/20 focus:outline-none"
            />
          </label>

          <div className="flex items-center gap-gutter-xs">
            {(
              [
                { id: 'all', label: `All (${documents.length})` },
                { id: 'pdf', label: `PDFs (${pdfCount})` },
                { id: 'images', label: `Images (${imageCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={
                  filter === tab.id
                    ? 'px-3 py-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm whitespace-nowrap'
                    : 'px-3 py-1.5 rounded-full bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface font-label text-label-sm whitespace-nowrap transition-colors'
                }
              >
                {tab.label}
              </button>
            ))}
          </div>
        </section>

        {/* Download List */}
        {documents.length === 0 ? (
          <div className="bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border rounded-lg p-gutter-xl sm:p-12 shadow-sm text-center flex flex-col items-center gap-gutter-md">
            <div className="w-14 h-14 rounded-full bg-light-accent-container dark:bg-dark-accent-container text-soft-blue dark:text-dark-accent flex items-center justify-center">
              <Download className="w-7 h-7" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-gutter-xs max-w-md">
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                No downloads available
              </h2>
              <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                Upload documents to download original files or convert images to PDF.
              </p>
            </div>
            <Link
              to="/upload"
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-3 mt-1 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 transition-opacity"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Upload Your First Document</span>
            </Link>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border rounded-lg p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
            <div className="w-12 h-12 rounded-full bg-light-surface-subtle dark:bg-dark-surface-subtle text-light-on-surface-muted dark:text-dark-on-surface-muted flex items-center justify-center">
              <FolderOpen className="w-6 h-6" aria-hidden="true" />
            </div>
            <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              No matching documents available to download.
            </p>
            <Link
              to="/upload"
              className="px-gutter-md py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
            >
              Upload Documents
            </Link>
          </div>
        ) : (
          <div className="bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border rounded-lg shadow-sm divide-y divide-light-border dark:divide-dark-border overflow-hidden">
            {filtered.map((doc) => {
              const isImg = isImageDocument(doc);
              return (
                <div
                  key={doc.id}
                  className="p-gutter-md sm:px-gutter-lg flex flex-col md:flex-row md:items-center justify-between gap-gutter-md"
                >
                  <div className="flex items-center gap-gutter-md min-w-0 flex-1">
                    <DocumentTypeIcon fileType={doc.fileType} />
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/documents/${doc.id}`}
                        className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface hover:text-light-accent dark:hover:text-dark-accent truncate block transition-colors"
                      >
                        {doc.title}
                      </Link>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-0.5">
                        <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                          {doc.fileType} · {formatBytes(doc.sizeBytes)} · {formatDate(doc.uploadedAt)}
                        </span>
                        <span className="hidden sm:inline-flex">
                          <CategoryBadge category={doc.category} />
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-gutter-xs shrink-0">
                    {isImg && (
                      <button
                        type="button"
                        disabled={convertingId === doc.id}
                        onClick={() => handleConvertToPdf(doc)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-light-accent-container dark:bg-dark-accent-container text-light-on-accent-container dark:text-dark-on-accent-container font-label text-label-md hover:opacity-90 transition-opacity disabled:opacity-60"
                      >
                        <FileDown className="w-4 h-4" aria-hidden="true" />
                        <span>{convertingId === doc.id ? 'Converting...' : 'Download as PDF'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDownloadOriginal(doc)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 transition-opacity"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      <span>{isImg ? 'Original Image' : 'Download PDF'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
