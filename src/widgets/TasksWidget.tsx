import { useState } from 'react';
import { Check, GripVertical, Plus, Trash2 } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { Gauge } from '../components/Gauge';
import { IconButton } from '../components/IconButton';
import type { Language, TaskItem, TaskPriority } from '../types/models';
import { getTranslator } from '../i18n';

interface TasksWidgetProps {
  tasks: TaskItem[];
  onChange: (next: TaskItem[]) => void;
  language: Language;
}

export function TasksWidget({ tasks, onChange, language }: TasksWidgetProps) {
  const t = getTranslator(language);
  const [text, setText] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dragId, setDragId] = useState<string | null>(null);

  const sorted = [...tasks].sort((a, b) => a.order - b.order);
  const doneCount = tasks.filter((x) => x.completed).length;
  const pct = tasks.length > 0 ? (doneCount / tasks.length) * 100 : 0;

  const addTask = () => {
    if (!text.trim()) return;
    onChange([
      ...tasks,
      {
        id: `tk-${Date.now()}`,
        title: text.trim(),
        completed: false,
        priority,
        order: tasks.length,
        createdAt: Date.now(),
      },
    ]);
    setText('');
  };

  const handleDrop = (targetId: string) => {
    if (!dragId || dragId === targetId) return;
    const list = [...sorted];
    const from = list.findIndex((i) => i.id === dragId);
    const to = list.findIndex((i) => i.id === targetId);
    if (from < 0 || to < 0) return;
    const [moved] = list.splice(from, 1);
    list.splice(to, 0, moved);
    onChange(list.map((item, idx) => ({ ...item, order: idx })));
    setDragId(null);
  };

  const priorityLabel = (p: TaskPriority) =>
    p === 'high' ? t('impactHigh') : p === 'medium' ? t('impactMedium') : t('impactLow');

  return (
    <GlassCard
      title={t('widgetTasks')}
      actions={
        <Gauge
          value={pct}
          size={36}
          strokeWidth={3.5}
          label={`${doneCount}/${tasks.length}`}
        />
      }
    >
      <div className="row-gap" style={{ marginBottom: 10 }}>
        <input
          className="input input--sm"
          placeholder={t('addTask')}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') addTask();
          }}
        />
        <select
          className="select select--sm"
          style={{ width: 92, flexShrink: 0 }}
          value={priority}
          onChange={(e) => setPriority(e.target.value as TaskPriority)}
          aria-label="Priority"
        >
          <option value="low">{t('impactLow')}</option>
          <option value="medium">{t('impactMedium')}</option>
          <option value="high">{t('impactHigh')}</option>
        </select>
        <IconButton label={t('addTask')} size="sm" bordered onClick={addTask}>
          <Plus size={14} />
        </IconButton>
      </div>

      {sorted.length === 0 ? (
        <div className="empty-state">{t('noTasks')}</div>
      ) : (
        <div className="task-list">
          {sorted.map((task) => (
            <div
              key={task.id}
              className={`task-row ${task.completed ? 'task-row--done' : ''}`}
              draggable
              onDragStart={() => setDragId(task.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(task.id)}
            >
              <GripVertical size={13} color="var(--text-soft)" style={{ cursor: 'grab', flexShrink: 0 }} />
              <button
                type="button"
                aria-label={`Toggle ${task.title}`}
                onClick={() =>
                  onChange(
                    tasks.map((i) => (i.id === task.id ? { ...i, completed: !i.completed } : i))
                  )
                }
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 6,
                  border: task.completed ? '1px solid var(--accent-strong)' : '1px solid rgba(31,45,39,0.28)',
                  background: task.completed ? 'var(--accent)' : 'rgba(255,255,255,0.6)',
                  color: '#fff',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  flexShrink: 0,
                  padding: 0,
                }}
              >
                {task.completed && <Check size={12} />}
              </button>
              <span className="task-title">{task.title}</span>
              <span
                className="soft-text"
                style={{
                  fontSize: 11,
                  color: task.priority === 'high' ? 'var(--loss-text)' : task.priority === 'medium' ? 'var(--warning-text)' : 'var(--text-soft)',
                }}
              >
                {priorityLabel(task.priority)}
              </span>
              <IconButton
                label={t('delete')}
                size="sm"
                onClick={() => onChange(tasks.filter((i) => i.id !== task.id))}
              >
                <Trash2 size={12} />
              </IconButton>
            </div>
          ))}
        </div>
      )}
    </GlassCard>
  );
}
