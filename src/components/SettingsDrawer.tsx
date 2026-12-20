import { useRef, useState } from 'react';
import {
  Database,
  Download,
  Info,
  LayoutGrid,
  Palette,
  Search,
  Settings as SettingsIcon,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import { BUNDLED_BACKGROUNDS } from '../lib/backgrounds';
import { POPULAR_TIMEZONES, SEARCH_ENGINES, WIDGET_CATALOG } from '../lib/defaults';
import { fileToDataUrl, saveImage } from '../lib/idb';
import { IconButton } from './IconButton';
import { Slider } from './Slider';
import { Toggle } from './Toggle';
import type {
  AccentPreset,
  ApiKeys,
  Language,
  SearchEngineId,
  Settings,
  WeekStart,
  WidgetSize,
} from '../types/models';
import { getTranslator, type I18nKey } from '../i18n';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  settings: Settings;
  onUpdateSettings: (patch: Partial<Settings>) => void;
  apiKeys: ApiKeys;
  onChangeApiKeys: (next: ApiKeys) => void;
  onCustomBgUploaded: (dataUrl: string) => void;
  onExportAll: () => void;
  onImportAll: (file: File) => void;
  onResetAll: () => void;
}

type Section = 'general' | 'appearance' | 'widgets' | 'search' | 'trading' | 'data' | 'about';

const ACCENT_COLORS: Array<{ id: AccentPreset; label: string; color: string }> = [
  { id: 'mint', label: 'Mint', color: '#3FAE8C' },
  { id: 'sage', label: 'Sage', color: '#5F7A68' },
  { id: 'sky', label: 'Sky', color: '#4C8FAF' },
  { id: 'sand', label: 'Sand', color: '#A6865E' },
];

export function SettingsDrawer({
  open,
  onClose,
  settings,
  onUpdateSettings,
  apiKeys,
  onChangeApiKeys,
  onCustomBgUploaded,
  onExportAll,
  onImportAll,
  onResetAll,
}: SettingsDrawerProps) {
  const t = getTranslator(settings.language);
  const [section, setSection] = useState<Section>('general');
  const bgFileRef = useRef<HTMLInputElement | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const navItems: Array<{ id: Section; label: string; icon: React.ReactNode }> = [
    { id: 'general', label: t('secGeneral'), icon: <SettingsIcon size={15} /> },
    { id: 'appearance', label: t('secAppearance'), icon: <Palette size={15} /> },
    { id: 'widgets', label: t('secWidgets'), icon: <LayoutGrid size={15} /> },
    { id: 'search', label: t('secSearch'), icon: <Search size={15} /> },
    { id: 'trading', label: t('secTrading'), icon: <TrendingUp size={15} /> },
    { id: 'data', label: t('secData'), icon: <Database size={15} /> },
    { id: 'about', label: t('secAbout'), icon: <Info size={15} /> },
  ];

  const handleUploadBg = async (file: File | null) => {
    if (!file) return;
    const dataUrl = await fileToDataUrl(file, 2200);
    await saveImage('custom-background', dataUrl);
    onCustomBgUploaded(dataUrl);
    onUpdateSettings({ useCustomBackground: true });
  };

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={t('settings')}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="drawer">
        <div className="modal__header">
          <h3 className="modal__title">{t('settings')}</h3>
          <IconButton label={t('close')} size="sm" onClick={onClose}>
            <X size={16} />
          </IconButton>
        </div>

        <div className="settings-layout">
          <nav className="settings-nav" aria-label="Settings sections">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`settings-nav-btn ${section === item.id ? 'settings-nav-btn--active' : ''}`}
                onClick={() => setSection(item.id)}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="settings-body">
            {section === 'general' && (
              <>
                <label className="field">
                  <span className="field__label">Display name</span>
                  <input
                    className="input"
                    value={settings.userName}
                    onChange={(e) => onUpdateSettings({ userName: e.target.value })}
                    placeholder="Trader"
                  />
                </label>

                <label className="field">
                  <span className="field__label">Language / اللغة</span>
                  <select
                    className="select"
                    value={settings.language}
                    onChange={(e) =>
                      onUpdateSettings({ language: e.target.value as Language })
                    }
                  >
                    <option value="en">English (LTR)</option>
                    <option value="ar">العربية (RTL)</option>
                  </select>
                </label>

                <div className="setting-row">
                  <span className="field__label">24-hour clock</span>
                  <Toggle
                    label="24-hour clock"
                    checked={settings.timeFormat === '24h'}
                    onChange={(on) => onUpdateSettings({ timeFormat: on ? '24h' : '12h' })}
                  />
                </div>

                <div className="setting-row">
                  <span className="field__label">Show seconds</span>
                  <Toggle
                    label="Show seconds"
                    checked={settings.showSeconds}
                    onChange={(on) => onUpdateSettings({ showSeconds: on })}
                  />
                </div>

                <label className="field">
                  <span className="field__label">Second timezone</span>
                  <select
                    className="select"
                    value={settings.secondTimezone}
                    onChange={(e) => onUpdateSettings({ secondTimezone: e.target.value })}
                  >
                    <option value="none">Hidden</option>
                    {POPULAR_TIMEZONES.map((tz) => (
                      <option key={tz} value={tz}>
                        {tz}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="field">
                  <span className="field__label">Calendar week starts on</span>
                  <select
                    className="select"
                    value={String(settings.weekStart)}
                    onChange={(e) =>
                      onUpdateSettings({ weekStart: Number(e.target.value) as WeekStart })
                    }
                  >
                    <option value="1">Monday</option>
                    <option value="0">Sunday</option>
                    <option value="6">Saturday</option>
                  </select>
                </label>
              </>
            )}

            {section === 'appearance' && (
              <>
                <div className="list-stack" style={{ gap: 8 }}>
                  <span className="field__label">Accent preset</span>
                  <div className="row-gap" style={{ gap: 12 }}>
                    {ACCENT_COLORS.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        aria-label={a.label}
                        title={a.label}
                        className={`accent-swatch ${settings.accent === a.id ? 'accent-swatch--active' : ''}`}
                        style={{ backgroundColor: a.color }}
                        onClick={() => onUpdateSettings({ accent: a.id })}
                      />
                    ))}
                  </div>
                </div>

                <div className="list-stack" style={{ gap: 8 }}>
                  <span className="field__label">Impasto backgrounds</span>
                  <div className="bg-swatch-grid">
                    {BUNDLED_BACKGROUNDS.map((bg) => (
                      <button
                        key={bg.id}
                        type="button"
                        className={`bg-swatch ${!settings.useCustomBackground && settings.backgroundId === bg.id ? 'bg-swatch--active' : ''}`}
                        style={{ backgroundImage: `url("${bg.url}")` }}
                        onClick={() =>
                          onUpdateSettings({ backgroundId: bg.id, useCustomBackground: false })
                        }
                      >
                        <span className="bg-swatch__label">
                          {settings.language === 'ar' ? bg.nameAr : bg.nameEn}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="row-gap wrap">
                  <button
                    type="button"
                    className="btn btn--sm"
                    onClick={() => bgFileRef.current?.click()}
                  >
                    <Upload size={13} />
                    Upload custom image
                  </button>
                  {settings.useCustomBackground && (
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => onUpdateSettings({ useCustomBackground: false })}
                    >
                      Use bundled
                    </button>
                  )}
                  <input
                    ref={bgFileRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => handleUploadBg(e.target.files?.[0] ?? null)}
                  />
                </div>

                <Slider
                  label="Background blur"
                  value={settings.backgroundBlur}
                  min={0}
                  max={20}
                  step={1}
                  unit="px"
                  onChange={(v) => onUpdateSettings({ backgroundBlur: v })}
                />

                <Slider
                  label="Contrast overlay"
                  value={Math.round(settings.backgroundOverlay * 100)}
                  min={0}
                  max={70}
                  step={2}
                  unit="%"
                  onChange={(v) => onUpdateSettings({ backgroundOverlay: v / 100 })}
                />

                <div className="setting-row">
                  <span className="field__label">Rotate background daily</span>
                  <Toggle
                    label="Rotate background daily"
                    checked={settings.dailyAutoRotate}
                    onChange={(on) => onUpdateSettings({ dailyAutoRotate: on })}
                  />
                </div>
              </>
            )}

            {section === 'widgets' && (
              <div className="list-stack" style={{ gap: 10 }}>
                {WIDGET_CATALOG.map((meta) => {
                  const cfg = settings.widgets.find((w) => w.id === meta.id) ?? {
                    id: meta.id,
                    enabled: false,
                    size: 'M' as WidgetSize,
                    order: 99,
                  };
                  return (
                    <div key={meta.id} className="row-between" style={{ padding: '4px 0', borderBottom: '1px solid var(--glass-border-subtle)' }}>
                      <span style={{ fontSize: 13 }}>{t(meta.labelKey as I18nKey)}</span>
                      <div className="row-gap">
                        <select
                          className="select select--sm"
                          style={{ width: 64 }}
                          value={cfg.size}
                          aria-label={`Size for ${meta.id}`}
                          onChange={(e) => {
                            const nextSize = e.target.value as WidgetSize;
                            onUpdateSettings({
                              activePreset: 'custom',
                              widgets: settings.widgets.map((w) =>
                                w.id === meta.id ? { ...w, size: nextSize } : w
                              ),
                            });
                          }}
                        >
                          <option value="S">S</option>
                          <option value="M">M</option>
                          <option value="L">L</option>
                        </select>
                        <Toggle
                          label={`Toggle ${meta.id}`}
                          checked={cfg.enabled}
                          onChange={(on) =>
                            onUpdateSettings({
                              activePreset: 'custom',
                              widgets: settings.widgets.map((w) =>
                                w.id === meta.id ? { ...w, enabled: on } : w
                              ),
                            })
                          }
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {section === 'search' && (
              <>
                <label className="field">
                  <span className="field__label">Default search engine</span>
                  <select
                    className="select"
                    value={settings.searchEngine}
                    onChange={(e) =>
                      onUpdateSettings({ searchEngine: e.target.value as SearchEngineId })
                    }
                  >
                    {SEARCH_ENGINES.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name}
                      </option>
                    ))}
                    <option value="custom">Custom URL template</option>
                  </select>
                </label>

                <label className="field">
                  <span className="field__label">Custom URL template (use %s for query)</span>
                  <input
                    className="input"
                    value={settings.customSearchUrl}
                    onChange={(e) => onUpdateSettings({ customSearchUrl: e.target.value })}
                    placeholder="https://example.com/search?q=%s"
                  />
                </label>
              </>
            )}

            {section === 'trading' && (
              <>
                <label className="field">
                  <span className="field__label">Trading timezone</span>
                  <select
                    className="select"
                    value={settings.tradingTimezone}
                    onChange={(e) => onUpdateSettings({ tradingTimezone: e.target.value })}
                  >
                    {POPULAR_TIMEZONES.map((tz) => (
                      <option key={tz} value={tz}>
                        {tz}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="form-grid-2">
                  <label className="field">
                    <span className="field__label">Account balance</span>
                    <input
                      type="number"
                      className="input tabular"
                      value={settings.riskDefaults.accountBalance}
                      onChange={(e) =>
                        onUpdateSettings({
                          riskDefaults: {
                            ...settings.riskDefaults,
                            accountBalance: Number(e.target.value) || 0,
                          },
                        })
                      }
                    />
                  </label>
                  <label className="field">
                    <span className="field__label">Default risk %</span>
                    <input
                      type="number"
                      step="0.1"
                      className="input tabular"
                      value={settings.riskDefaults.riskPercent}
                      onChange={(e) =>
                        onUpdateSettings({
                          riskDefaults: {
                            ...settings.riskDefaults,
                            riskPercent: Number(e.target.value) || 0,
                          },
                        })
                      }
                    />
                  </label>
                </div>

                <div className="form-grid-2">
                  <label className="field">
                    <span className="field__label">Max daily loss ({settings.riskDefaults.currency})</span>
                    <input
                      type="number"
                      className="input tabular"
                      value={settings.riskDefaults.maxDailyLoss}
                      onChange={(e) =>
                        onUpdateSettings({
                          riskDefaults: {
                            ...settings.riskDefaults,
                            maxDailyLoss: Number(e.target.value) || 0,
                          },
                        })
                      }
                    />
                  </label>
                  <label className="field">
                    <span className="field__label">Max daily trades</span>
                    <input
                      type="number"
                      className="input tabular"
                      value={settings.riskDefaults.maxDailyTrades}
                      onChange={(e) =>
                        onUpdateSettings({
                          riskDefaults: {
                            ...settings.riskDefaults,
                            maxDailyTrades: Number(e.target.value) || 0,
                          },
                        })
                      }
                    />
                  </label>
                </div>

                <hr className="divider-line" />

                <div className="setting-row">
                  <span className="field__label">Focus Mode (hide numbers outside hours)</span>
                  <Toggle
                    label="Focus Mode"
                    checked={settings.focusHours.enabled}
                    onChange={(on) =>
                      onUpdateSettings({
                        focusHours: { ...settings.focusHours, enabled: on },
                      })
                    }
                  />
                </div>
                {settings.focusHours.enabled && (
                  <div className="form-grid-2">
                    <label className="field">
                      <span className="field__label">Start hour (0–23)</span>
                      <input
                        type="number"
                        min={0}
                        max={23}
                        className="input tabular"
                        value={settings.focusHours.startHour}
                        onChange={(e) =>
                          onUpdateSettings({
                            focusHours: {
                              ...settings.focusHours,
                              startHour: Math.max(0, Math.min(23, Number(e.target.value) || 0)),
                            },
                          })
                        }
                      />
                    </label>
                    <label className="field">
                      <span className="field__label">End hour (0–23)</span>
                      <input
                        type="number"
                        min={0}
                        max={23}
                        className="input tabular"
                        value={settings.focusHours.endHour}
                        onChange={(e) =>
                          onUpdateSettings({
                            focusHours: {
                              ...settings.focusHours,
                              endHour: Math.max(0, Math.min(23, Number(e.target.value) || 0)),
                            },
                          })
                        }
                      />
                    </label>
                  </div>
                )}

                <hr className="divider-line" />

                <div className="soft-text">
                  API keys are stored locally in chrome.storage.local and never leave your browser except to the respective provider.
                </div>
                <label className="field">
                  <span className="field__label">Twelve Data API key (optional)</span>
                  <input
                    type="password"
                    className="input"
                    value={apiKeys.twelveData}
                    onChange={(e) => onChangeApiKeys({ ...apiKeys, twelveData: e.target.value })}
                    placeholder="Paste Twelve Data key"
                  />
                </label>
                <label className="field">
                  <span className="field__label">Finnhub API key (optional)</span>
                  <input
                    type="password"
                    className="input"
                    value={apiKeys.finnhub}
                    onChange={(e) => onChangeApiKeys({ ...apiKeys, finnhub: e.target.value })}
                    placeholder="Paste Finnhub key"
                  />
                </label>
                <label className="field">
                  <span className="field__label">Economic Calendar JSON URL (optional)</span>
                  <input
                    className="input"
                    value={apiKeys.economicCalendarUrl}
                    onChange={(e) =>
                      onChangeApiKeys({ ...apiKeys, economicCalendarUrl: e.target.value })
                    }
                    placeholder="https://finnhub.io/api/v1/calendar/economic"
                  />
                </label>
                <label className="field">
                  <span className="field__label">Economic Calendar token (optional)</span>
                  <input
                    type="password"
                    className="input"
                    value={apiKeys.economicCalendarKey}
                    onChange={(e) =>
                      onChangeApiKeys({ ...apiKeys, economicCalendarKey: e.target.value })
                    }
                  />
                </label>
              </>
            )}

            {section === 'data' && (
              <div className="list-stack" style={{ gap: 12 }}>
                <button type="button" className="btn" onClick={onExportAll}>
                  <Download size={15} />
                  {t('exportBackup')}
                </button>
                <button type="button" className="btn" onClick={() => importRef.current?.click()}>
                  <Upload size={15} />
                  {t('importBackup')}
                </button>
                <input
                  ref={importRef}
                  type="file"
                  accept=".json"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onImportAll(f);
                  }}
                />
                <hr className="divider-line" />
                <button type="button" className="btn btn--danger" onClick={onResetAll}>
                  {t('resetAll')}
                </button>
              </div>
            )}

            {section === 'about' && (
              <div className="list-stack" style={{ gap: 12 }}>
                <div style={{ fontSize: 16, fontWeight: 600 }}>
                  Mint Breeze — Trader Edition
                </div>
                <div className="muted-text" style={{ lineHeight: 1.6 }}>
                  Version 1.0.0 · Manifest V3 Chrome Extension. A calm, light, oil-paint impasto New Tab built with React, TypeScript, and local-first storage.
                </div>
                <div className="warning-banner">{t('disclaimer')}</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
