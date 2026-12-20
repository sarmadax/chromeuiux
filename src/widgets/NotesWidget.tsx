import { useEffect, useRef, useState } from 'react';
import { Bold, CheckSquare, List, Plus, Trash2 } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { IconButton } from '../components/IconButton';
import type { Language, NoteItem } from '../types/models';
import { getTranslator } from '../i18n';

interface NotesWidgetProps {
  notes: NoteItem[];
  onChange: (next: NoteItem[]) => void;
  language: Language;
}

export function NotesWidget({ notes, onChange, language }: NotesWidgetProps) {
  const t = getTranslator(language);
  const [activeId, setActiveId] = useState<string>(() => notes[0]?.id ?? '');
  const active = notes.find((n) => n.id === activeId) ?? notes[0];
  const [draftTitle, setDraftTitle] = useState(active?.title ?? '');
  const [draftContent, setDraftContent] = useState(active?.content ?? '');
  const textRef = useRef<HTMLTextAreaElement | null>(null);
  const saveTimer = useRef<number | null>(null);

  useEffect(() => {
    if (active) {
      setDraftTitle(active.title);
      setDraftContent(active.content);
      setActiveId(active.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.id]);

  const scheduleSave = (id: string, title: string, content: string) => {
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      onChange(
        notes.map((n) => (n.id === id ? { ...n, title, content, updatedAt: Date.now() } : n))
      );
    }, 350);
  };

  const createNote = () => {
    const id = `note-${Date.now()}`;
    const created: NoteItem = { id, title: 'Untitled note', content: '', updatedAt: Date.now() };
    onChange([created, ...notes]);
    setActiveId(id);
    setDraftTitle(created.title);
    setDraftContent('');
  };

  const deleteActive = () => {
    if (!active) return;
    const next = notes.filter((n) => n.id !== active.id);
    onChange(next);
    setActiveId(next[0]?.id ?? '');
  };

  const insertFormatting = (prefix: string, suffix = '') => {
    const el = textRef.current;
    if (!el || !active) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = draftContent.slice(start, end);
    const replacement = `${prefix}${selected}${suffix}`;
    const next = draftContent.slice(0, start) + replacement + draftContent.slice(end);
    setDraftContent(next);
    scheduleSave(active.id, draftTitle, next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    });
  };

  return (
    <GlassCard
      title={t('widgetNotes')}
      actions={
        <>
          <IconButton label={t('newNote')} size="sm" onClick={createNote}>
            <Plus size={15} />
          </IconButton>
          {active && (
            <IconButton label={t('delete')} size="sm" onClick={deleteActive}>
              <Trash2 size={14} />
            </IconButton>
          )}
        </>
      }
    >
      {!active ? (
        <div className="empty-state">
          <button type="button" className="btn btn--sm" onClick={createNote}>
            <Plus size={13} />
            {t('newNote')}
          </button>
        </div>
      ) : (
        <div className="notes-layout">
          <div className="notes-list">
            {notes.map((n) => (
              <button
                key={n.id}
                type="button"
                className={`note-item-btn ${n.id === active.id ? 'note-item-btn--active' : ''}`}
                onClick={() => setActiveId(n.id)}
              >
                {n.title || 'Untitled'}
              </button>
            ))}
          </div>

          <div className="list-stack" style={{ gap: 6, minWidth: 0 }}>
            <input
              className="input input--sm"
              style={{ fontWeight: 600 }}
              value={draftTitle}
              placeholder="Note title"
              onChange={(e) => {
                setDraftTitle(e.target.value);
                scheduleSave(active.id, e.target.value, draftContent);
              }}
            />
            <div className="note-toolbar">
              <IconButton label="Bold" size="sm" onClick={() => insertFormatting('**', '**')}>
                <Bold size={13} />
              </IconButton>
              <IconButton label="Bullet list" size="sm" onClick={() => insertFormatting('\n• ')}>
                <List size={13} />
              </IconButton>
              <IconButton label="Checklist item" size="sm" onClick={() => insertFormatting('\n☐ ')}>
                <CheckSquare size={13} />
              </IconButton>
            </div>
            <textarea
              ref={textRef}
              className="textarea"
              style={{ flex: 1, minHeight: 120 }}
              value={draftContent}
              placeholder="Write ideas, levels, or reflections..."
              onChange={(e) => {
                setDraftContent(e.target.value);
                scheduleSave(active.id, draftTitle, e.target.value);
              }}
            />
          </div>
        </div>
      )}
    </GlassCard>
  );
}
