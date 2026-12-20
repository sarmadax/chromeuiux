import { useState } from 'react';
import { Modal } from './Modal';
import type { Language, ViewMode } from '../types/models';
import { getTranslator } from '../i18n';

interface OnboardingModalProps {
  open: boolean;
  onComplete: (data: { userName: string; language: Language; mode: ViewMode }) => void;
}

export function OnboardingModal({ open, onComplete }: OnboardingModalProps) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [language, setLanguage] = useState<Language>('en');
  const [mode, setMode] = useState<ViewMode>('trading');

  const t = getTranslator(language);

  return (
    <Modal
      open={open}
      title={t('welcomeTitle')}
      onClose={() => onComplete({ userName: name.trim(), language, mode })}
      footer={
        <div className="row-between" style={{ width: '100%' }}>
          <span className="soft-text tabular">{step + 1} / 3</span>
          <div className="row-gap">
            {step > 0 && (
              <button type="button" className="btn btn--ghost" onClick={() => setStep(step - 1)}>
                {t('onboardingBack')}
              </button>
            )}
            {step < 2 ? (
              <button type="button" className="btn btn--primary" onClick={() => setStep(step + 1)}>
                {t('onboardingNext')}
              </button>
            ) : (
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => onComplete({ userName: name.trim(), language, mode })}
              >
                {t('onboardingFinish')}
              </button>
            )}
          </div>
        </div>
      }
    >
      <p className="muted-text" style={{ margin: 0, fontSize: 13.5 }}>
        {t('welcomeSubtitle')}
      </p>

      {step === 0 && (
        <label className="field">
          <span className="field__label">{t('onboardingNameLabel')}</span>
          <input
            autoFocus
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('onboardingNamePlaceholder')}
          />
        </label>
      )}

      {step === 1 && (
        <div className="form-grid-2">
          <button
            type="button"
            className={`btn ${language === 'en' ? 'btn--primary' : ''}`}
            onClick={() => setLanguage('en')}
          >
            English (LTR)
          </button>
          <button
            type="button"
            className={`btn ${language === 'ar' ? 'btn--primary' : ''}`}
            onClick={() => setLanguage('ar')}
          >
            العربية (RTL)
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="form-grid-2">
          <button
            type="button"
            className={`btn ${mode === 'trading' ? 'btn--primary' : ''}`}
            onClick={() => setMode('trading')}
          >
            {t('modeTrading')}
          </button>
          <button
            type="button"
            className={`btn ${mode === 'calm' ? 'btn--primary' : ''}`}
            onClick={() => setMode('calm')}
          >
            {t('modeCalm')}
          </button>
        </div>
      )}
    </Modal>
  );
}
