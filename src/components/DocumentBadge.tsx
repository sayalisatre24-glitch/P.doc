import { FileImage, FileText } from 'lucide-react';
import type { DocumentFileType } from '../types/vault';

export function CategoryBadge({ category }: { category: string }) {
  const trimmed = category.trim();
  if (!trimmed) return null;

  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-label-sm whitespace-nowrap bg-light-accent-container dark:bg-dark-accent-container text-light-on-accent-container dark:text-dark-on-accent-container">
      {trimmed}
    </span>
  );
}

export function DocumentTypeIcon({
  fileType,
  size = 'md',
}: {
  fileType: DocumentFileType;
  size?: 'sm' | 'md' | 'lg';
}) {
  const isImage = fileType === 'PNG' || fileType === 'JPG' || fileType === 'JPEG';
  const Icon = isImage ? FileImage : FileText;

  const boxSize =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-12 h-12' : 'w-10 h-10';
  const iconSize =
    size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';

  return (
    <div
      className={`${boxSize} rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0`}
    >
      <Icon className={iconSize} aria-hidden="true" />
    </div>
  );
}
