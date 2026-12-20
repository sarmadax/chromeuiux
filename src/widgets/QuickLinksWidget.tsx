import { useState } from 'react';
import { ExternalLink, Plus, Trash2 } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { IconButton } from '../components/IconButton';
import { Modal } from '../components/Modal';
import { safeExternalUrl } from '../lib/storage';
import type { Language, QuickLinkItem } from '../types/models';
import { getTranslator } from '../i18n';

interface QuickLinksWidgetProps {
  links: QuickLinkItem[];
  onChange: (next: QuickLinkItem[]) => void;
  language: Language;
}

export function QuickLinksWidget({ links, onChange, language }: QuickLinksWidgetProps) {
  const t = getTranslator(language);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('https://');
  const [subtitle, setSubtitle] = useState('');

  const add = () => {
    const clean = safeExternalUrl(url);
    if (!title.trim() || !clean) return;
    onChange([
      ...links,
      { id: `ql-${Date.now()}`, title: title.trim(), url: clean, subtitle: subtitle.trim() || 'Link' },
    ]);
    setTitle('');
    setUrl('https://');
    setSubtitle('');
    setOpen(false);
  };

  return (
    <GlassCard
      title={t('widgetQuickLinks')}
      actions={
        <IconButton label={t('addBookmark')} size="sm" onClick={() => setOpen(true)}>
          <Plus size={15} />
        </IconButton>
      }
    >
      <div className="tile-grid">
        {links.map((l) => (
          <div key={l.id} className="bookmark-tile">
            <a
              href={l.url}
              rel="noreferrer"
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, width: '100%' }}
            >
              <span className="bookmark-favicon">
                <ExternalLink size={13} strokeWidth={1.7} />
              </span>
              <span className="bookmark-label" style={{ fontWeight: 500 }}>{l.title}</span>
              <span className="bookmark-sub">{l.subtitle}</span>
            </a>
            <div className="tile-actions">
              <IconButton
                label={t('delete')}
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange(links.filter((x) => x.id !== l.id));
                }}
              >
                <Trash2 size={11} />
              </IconButton>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={open}
        title={t('widgetQuickLinks')}
        onClose={() => setOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setOpen(false)}>
              {t('cancel')}
            </button>
            <button type="button" className="btn btn--primary" onClick={add}>
              {t('save')}
            </button>
          </>
        }
      >
        <label className="field">
          <span className="field__label">Title</span>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="TradingView" />
        </label>
        <label className="field">
          <span className="field__label">Subtitle</span>
          <input className="input" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="Charts" />
        </label>
        <label className="field">
          <span className="field__label">URL</span>
          <input className="input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." />
        </label>
      </Modal>
    </GlassCard>
  );
}
