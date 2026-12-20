import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  children: ReactNode;
  size?: 'sm' | 'md';
  bordered?: boolean;
  active?: boolean;
}

export function IconButton({
  label,
  children,
  size = 'md',
  bordered = false,
  active = false,
  className = '',
  ...rest
}: IconButtonProps) {
  const classes = [
    'icon-btn',
    size === 'sm' ? 'icon-btn--sm' : '',
    bordered ? 'icon-btn--bordered' : '',
    active ? 'icon-btn--active' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type="button"
      className={classes}
      aria-label={label}
      title={label}
      {...rest}
    >
      {children}
    </button>
  );
}
