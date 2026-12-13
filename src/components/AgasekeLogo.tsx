interface AgasekeLogoProps {
  className?: string;
}

export function AgasekeLogo({ className = '' }: AgasekeLogoProps) {
  return (
    <span className={`inline-flex items-baseline gap-1.5 leading-none whitespace-nowrap shrink-0 select-none ${className}`}>
      <span
        className="font-semibold tracking-tight text-lg text-ink dark:text-cream"
        style={{ fontFamily: 'var(--font-serif)' }}
      >
        Agaseke
      </span>
      <span
        className="text-2xl text-agaseke-red dark:text-[#FF5A5F] leading-none"
        style={{ fontFamily: 'var(--font-script)' }}
      >
        Wishes
      </span>
    </span>
  );
}
