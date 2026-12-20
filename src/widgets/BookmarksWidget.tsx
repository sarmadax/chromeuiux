import { useState } from 'react';
import { Download, Pencil, Plus, Trash2 } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { IconButton } from '../components/IconButton';
import { Modal } from '../components/Modal';
import { getFaviconUrl, safeExternalUrl } from '../lib/storage';
import type { BookmarkItem, Language } from '../types/models';
import { getTranslator } from '../i18n';

interface BookmarksWidgetProps {
  bookmarks: BookmarkItem[];
  onChange: (next: BookmarkItem[]) => void;
  language: Language;
  onNotify: (title: string, message: string) => void;
}

function TileFavicon({ url, title }: { url: string; title: string }) {
  const [failed, setFailed] = useState(false);
  const fav = getFaviconUrl(url);
  if (!fav || failed) {
    return (
      <span className="bookmark-favicon" aria-hidden="true">
        {title.trim().slice(0, 1).toUpperCase() || '•'}
      </span>
    );
  }
  return (
    <img
      src={fav}
      alt=""
      className="bookmark-favicon"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}

export function BookmarksWidget({ bookmarks, onChange, language, onNotify }: BookmarksWidgetProps) {
  const t = getTranslator(language);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BookmarkItem | null>(null);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [dragId, setDragId] = useState<string | null>(null);

  const sorted = [...bookmarks].sort((a, b) => a.order - b.order);

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setUrl('https://');
    setModalOpen(true);
  };

  const openEdit = (item: BookmarkItem) => {
    setEditing(item);
    setTitle(item.title);
    setUrl(item.url);
    setModalOpen(true);
  };

  const saveBookmark = () => {
    const cleanUrl = safeExternalUrl(url);
    if (!title.trim() || !cleanUrl) return;
    if (editing) {
      onChange(
        bookmarks.map((b) =>
          b.id === editing.id ? { ...b, title: title.trim(), url: cleanUrl } : b
        )
      );
    } else {
      onChange([
        ...bookmarks,
        {
          id: `bm-${Date.now()}`,
          title: title.trim(),
          url: cleanUrl,
          order: bookmarks.length,
        },
      ]);
    }
    setModalOpen(false);
  };

  const handleImport = async () => {
    if (typeof chrome === 'undefined' || !chrome.bookmarks?.getTree) {
      onNotify(t('widgetBookmarks'), 'Browser bookmarks API is active when loaded as a Chrome Extension.');
      return;
    }
    try {
      const tree = await chrome.bookmarks.getTree();
      const collected: BookmarkItem[] = [];
      const walk = (nodes: chrome.bookmarks.BookmarkTreeNode[]) => {
        for (const n of nodes) {
          if (n.url && /^https?:\/\//i.test(n.url) && collected.length < 18) {
            collected.push({
              id: `cb-${n.id}`,
              title: n.title || new URL(n.url).hostname,
              url: n.url,
              order: bookmarks.length + collected.length,
            });
          }
          if (n.children) walk(n.children);
        }
      };
      walk(tree);
      if (collected.length > 0) {
        const existingUrls = new Set(bookmarks.map((b) => b.url));
        const unique = collected.filter((c) => !existingUrls.has(c.url));
        onChange([...bookmarks, ...unique]);
        onNotify(t('widgetBookmarks'), `Imported ${unique.length} bookmarks.`);
      }
    } catch {
      onNotify(t('widgetBookmarks'), 'Could not access browser bookmarks.');
    }
  };

  const handleDrop = (targetId: string) => {
    if (!dragId || dragId === targetId) return;
    const list = [...sorted];
    const fromIdx = list.findIndex((b) => b.id === dragId);
    const toIdx = list.findIndex((b) => b.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    onChange(list.map((item, idx) => ({ ...item, order: idx })));
    setDragId(null);
  };

  return (
    <GlassCard
      title={t('widgetBookmarks')}
      actions={
        <>
          <IconButton label={t('importChromeBookmarks')} size="sm" onClick={handleImport}>
            <Download size={14} />
          </IconButton>
          <IconButton label={t('addBookmark')} size="sm" onClick={openAdd}>
            <Plus size={15} />
          </IconButton>
        </>
      }
    >
      {sorted.length === 0 ? (
        <div className="empty-state">
          <span>{t('noBookmarks')}</span>
          <button type="button" className="btn btn--sm" onClick={openAdd}>
            <Plus size={13} />
            {t('addBookmark')}
          </button>
        </div>
      ) : (
        <div className="tile-grid">
          {sorted.map((item) => (
            <div
              key={item.id}
              className="bookmark-tile"
              draggable
              onDragStart={() => setDragId(item.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(item.id)}
            >
              <a
                href={item.url}
                rel="noreferrer"
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, width: '100%' }}
              >
                <TileFavicon url={item.url} title={item.title} />
                <span className="bookmark-label">{item.title}</span>
              </a>
              <div className="tile-actions">
                <IconButton label="Edit" size="sm" onClick={(e) => { e.stopPropagation(); openEdit(item); }}>
                  <Pencil size={11} />
                </IconButton>
                <IconButton
                  label={t('delete')}
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onChange(bookmarks.filter((b) => b.id !== item.id));
                  }}
                >
                  <Trash2 size={11} />
                </IconButton>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editing ? 'Edit bookmark' : 'Add bookmark'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setModalOpen(false)}>
              {t('cancel')}
            </button>
            <button type="button" className="btn btn--primary" onClick={saveBookmark}>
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
          <span className="field__label">URL</span>
          <input className="input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." />
        </label>
      </Modal>
    </GlassCard>
  );
}
