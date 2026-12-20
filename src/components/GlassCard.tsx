import type { ReactNode } from 'react';

interface GlassCardProps {
  title?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  tone?: 'default' | 'warning' | 'celebrate';
  interactive?: boolean;
  delayMs?: number;
}

export function GlassCard({
  title,
  actions,
  children,
  className = '',
  tone = 'default',
  interactive = false,
  delayMs = 0,
}: GlassCardProps) {
  const classes = [
    'glass-card',
    'enter-stagger',
    interactive ? 'glass-card--interactive' : '',
    tone === 'warning' ? 'glass-card--warning' : '',
    tone === 'celebrate' ? 'glass-card--celebrate' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section
      className={classes}
      style={delayMs > 0 ? { animationDelay: `${delayMs}ms` } : undefined}
    >
      {(title || actions) && (
        <header className="glass-card__header">
          {title ? <h2 className="glass-card__title">{title}</h2> : <span />}
          {actions && <div className="glass-card__actions">{actions}</div>}
        </header>
      )}
      <div className="glass-card__body">{children}</div>
    </section>
  );
}
