import { BdiNumber } from '@/components/common/BdiNumber';
import { Icon } from '@/components/common/Icon';
import { useSurvey } from '@/context/SurveyContext';
import { DEFAULT_ALERT_THRESHOLD } from '@/data/constants';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const { settings, updateSettings, t } = useSurvey();

  if (!isOpen) return null;

  const syncOptions = [
    { value: 15, label: t.autoSyncOptions.s15 },
    { value: 30, label: t.autoSyncOptions.s30 },
    { value: 60, label: t.autoSyncOptions.s60 },
    { value: 0, label: t.autoSyncOptions.off },
  ];

  return (
    <div
      className="ud-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={t.settingsTitle}
    >
      <div className="ud-modal">
        <div className="ud-modal-head">
          <div>
            <h2 className="ud-h">{t.settingsTitle}</h2>
            <p className="ud-p">{t.settingsSub}</p>
          </div>
          <button
            type="button"
            className="ud-icon-btn"
            onClick={onClose}
            aria-label={t.doneBtn}
          >
            <Icon name="x" />
          </button>
        </div>

        <div className="ud-modal-body ud-settings-stack">
          {/* 1. حد التنبيه */}
          <div className="ud-setting-card">
            <div className="ud-sech">
              <strong>
                <Icon name="sliders" /> {t.thresholdSettingTitle}
              </strong>
              <span className="ud-pill">
                <BdiNumber value={settings.threshold.toFixed(2)} /> {t.outOf5}
              </span>
            </div>
            <input
              type="range"
              min={2.5}
              max={4.5}
              step={0.05}
              value={settings.threshold}
              onChange={(e) =>
                updateSettings({ threshold: Number(e.target.value) })
              }
              className="ud-range"
            />
            <div className="ud-range-meta">
              <span>{t.lenientLabel}</span>
              <button
                type="button"
                className="ud-link-btn"
                onClick={() =>
                  updateSettings({ threshold: DEFAULT_ALERT_THRESHOLD })
                }
              >
                {t.restoreDefaultThreshold}
              </button>
              <span>{t.strictLabel}</span>
            </div>
          </div>

          {/* 2. المزامنة التلقائية */}
          <div className="ud-setting-card">
            <div className="ud-sech">
              <strong>
                <Icon name="refresh" /> {t.autoSyncSettingTitle}
              </strong>
            </div>
            <p className="ud-p">{t.autoSyncSub}</p>
            <div className="ud-sync-pills">
              {syncOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`ud-chip-btn${
                    settings.autoSyncSeconds === opt.value ? ' is-active-blue' : ''
                  }`}
                  onClick={() => updateSettings({ autoSyncSeconds: opt.value })}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3. محرك الذكاء الاصطناعي */}
          <div className="ud-setting-card">
            <div className="ud-sech">
              <strong>
                <Icon name="sparkles" /> {t.aiEngineSettingTitle}
              </strong>
            </div>

            <div className="ud-ai-mode-grid">
              <button
                type="button"
                className={`ud-role-item${
                  settings.aiMode === 'local' ? ' is-active' : ''
                }`}
                onClick={() => updateSettings({ aiMode: 'local' })}
              >
                <div>
                  <b>{t.offlineNlpTitle}</b>
                  <small>{t.offlineNlpDesc}</small>
                </div>
                {settings.aiMode === 'local' ? <Icon name="check" /> : null}
              </button>

              <button
                type="button"
                className={`ud-role-item${
                  settings.aiMode === 'gemini' ? ' is-active' : ''
                }`}
                onClick={() => updateSettings({ aiMode: 'gemini' })}
              >
                <div>
                  <b>{t.geminiApiTitle}</b>
                  <small>{t.geminiApiDesc}</small>
                </div>
                {settings.aiMode === 'gemini' ? <Icon name="check" /> : null}
              </button>
            </div>

            {settings.aiMode === 'gemini' ? (
              <label className="ud-field ud-mt-sm">
                <span>{t.geminiKeyLabel}</span>
                <input
                  type="password"
                  placeholder="AIzaSy..."
                  value={settings.geminiApiKey}
                  onChange={(e) =>
                    updateSettings({ geminiApiKey: e.target.value })
                  }
                />
              </label>
            ) : null}
          </div>
        </div>

        <div className="ud-modal-foot">
          <button type="button" className="ud-btn is-dark" onClick={onClose}>
            {t.doneBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
