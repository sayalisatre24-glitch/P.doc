interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

export function BrandLogo({ size = 'md', showText = true, className = '' }: BrandLogoProps) {
  const boxClass =
    size === 'sm'
      ? 'w-7 h-7 text-[15px]'
      : size === 'lg'
        ? 'w-10 h-10 text-[22px]'
        : 'w-8 h-8 text-[17px]';

  const textClass =
    size === 'sm'
      ? 'text-title-md'
      : size === 'lg'
        ? 'text-headline-md'
        : 'text-title-lg';

  return (
    <span className={`inline-flex items-center gap-gutter-sm select-none ${className}`}>
      <span
        aria-hidden="true"
        className={`${boxClass} rounded bg-soft-blue text-white font-headline font-bold flex items-center justify-center leading-none shrink-0`}
      >
        P
      </span>
      {showText && (
        <span
          className={`font-headline font-bold ${textClass} text-light-on-surface dark:text-dark-on-surface tracking-tight`}
        >
          P.doc
        </span>
      )}
    </span>
  );
}
