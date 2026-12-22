import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  Copy,
  MessageCircle,
  Share2,
  X,
} from 'lucide-react';
import { useVault } from '../context/VaultContext';
import {
  copyDocumentShareLink,
  SHARE_LINK_TTL_SECONDS,
  shareToChatGPT,
  shareToWhatsApp,
  shareViaNativeSheet,
} from '../services/shareService';
import { formatBytes } from '../services/vaultService';
import type { VaultDocument } from '../types/vault';
import { DocumentTypeIcon } from './DocumentBadge';
import { StatusBanner } from './StatusBanner';

interface ShareModalProps {
  doc: VaultDocument | null;
  open: boolean;
  onClose: () => void;
}

type ShareActionId = 'whatsapp' | 'chatgpt' | 'more' | 'copy';

export function ShareModal({ doc, open, onClose }: ShareModalProps) {
  const { user, isSupabaseReady } = useVault();
  const [busyAction, setBusyAction] = useState<ShareActionId | null>(null);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!open) {
      setFeedback(null);
      setCopied(false);
      setBusyAction(null);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || !doc) return null;

  const isOwner = Boolean(user.id) && (!doc.userId || doc.userId === user.id);
  const expiryMinutes = Math.round(SHARE_LINK_TTL_SECONDS / 60);

  const runAction = async (
    actionId: ShareActionId,
    fn: () => Promise<{ ok: boolean; message: string; mode?: 'file' | 'link' | 'cancelled' }>,
  ) => {
    if (!isOwner) {
      setFeedback({
        variant: 'error',
        message: 'Only the owner of this document can share it.',
      });
      return;
    }

    setBusyAction(actionId);
    setFeedback(null);
    try {
      const result = await fn();
      if (result.mode === 'cancelled') return;

      if (result.ok) {
        if (actionId === 'copy') setCopied(true);
        setFeedback({ variant: 'success', message: result.message });
      } else {
        setFeedback({ variant: 'info', message: result.message });
      }
    } catch (err) {
      setFeedback({
        variant: 'error',
        message: err instanceof Error ? err.message : 'Unable to share this document.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-gutter-md bg-light-on-surface/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md rounded-t-xl sm:rounded-lg bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border p-gutter-lg shadow-xl flex flex-col gap-gutter-md max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <DocumentTypeIcon fileType={doc.fileType} />
            <div className="min-w-0">
              <h2
                id="share-modal-title"
                className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface truncate"
              >
                Share Document
              </h2>
              <p className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted truncate">
                {doc.fileName} · {formatBytes(doc.sizeBytes)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share modal"
            className="p-1.5 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Security Warning */}
        <div className="p-gutter-md rounded-md bg-warning-container/70 dark:bg-dark-surface border border-warning/30 dark:border-warning/40 flex items-start gap-gutter-sm">
          <AlertTriangle
            className="w-4 h-4 text-warning shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="flex flex-col gap-0.5">
            <p className="font-label text-label-md text-on-warning-container dark:text-dark-on-surface">
              Check before sharing sensitive files
            </p>
            <p className="font-body text-body-sm text-on-warning-container/90 dark:text-dark-on-surface-muted">
              Anyone who receives this shared file or valid link may save or forward it.
              {isSupabaseReady
                ? ` Share links expire automatically after ${expiryMinutes} minutes.`
                : ' Storage stays private — no permanent public URL is generated.'}
            </p>
          </div>
        </div>

        {feedback && (
          <StatusBanner
            variant={feedback.variant}
            message={feedback.message}
            onDismiss={() => setFeedback(null)}
          />
        )}

        {/* Touch-friendly 4 Share Options */}
        <div className="grid grid-cols-2 gap-gutter-sm">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => runAction('whatsapp', () => shareToWhatsApp(doc, user.id))}
            className="min-h-[88px] p-gutter-md rounded-lg border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface hover:border-light-accent dark:hover:border-dark-accent hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle transition-colors flex flex-col items-center justify-center gap-2 text-center disabled:opacity-60"
          >
            <span className="w-10 h-10 rounded-full bg-success-container text-on-success-container flex items-center justify-center">
              <MessageCircle className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              {busyAction === 'whatsapp' ? 'Opening...' : 'WhatsApp'}
            </span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => runAction('chatgpt', () => shareToChatGPT(doc, user.id))}
            className="min-h-[88px] p-gutter-md rounded-lg border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface hover:border-light-accent dark:hover:border-dark-accent hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle transition-colors flex flex-col items-center justify-center gap-2 text-center disabled:opacity-60"
          >
            <span className="w-10 h-10 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center">
              <Bot className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              {busyAction === 'chatgpt' ? 'Opening...' : 'ChatGPT'}
            </span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => runAction('more', () => shareViaNativeSheet(doc, user.id))}
            className="min-h-[88px] p-gutter-md rounded-lg border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface hover:border-light-accent dark:hover:border-dark-accent hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle transition-colors flex flex-col items-center justify-center gap-2 text-center disabled:opacity-60"
          >
            <span className="w-10 h-10 rounded-full bg-light-accent-container dark:bg-dark-accent-container text-light-on-accent-container dark:text-dark-on-accent-container flex items-center justify-center">
              <Share2 className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              {busyAction === 'more' ? 'Sharing...' : 'More Apps'}
            </span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => runAction('copy', () => copyDocumentShareLink(doc, user.id))}
            className="min-h-[88px] p-gutter-md rounded-lg border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface hover:border-light-accent dark:hover:border-dark-accent hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle transition-colors flex flex-col items-center justify-center gap-2 text-center disabled:opacity-60"
          >
            <span className="w-10 h-10 rounded-full bg-light-surface-subtle dark:bg-dark-surface-subtle text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border flex items-center justify-center">
              {copied ? (
                <Check className="w-5 h-5 text-success" aria-hidden="true" />
              ) : (
                <Copy className="w-5 h-5" aria-hidden="true" />
              )}
            </span>
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              {copied ? 'Link Copied' : busyAction === 'copy' ? 'Copying...' : 'Copy Document Link'}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded bg-light-surface-card dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border font-label text-label-md hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle transition-colors"
        >
          Done
        </button>
      </div>
    </div>
  );
}
