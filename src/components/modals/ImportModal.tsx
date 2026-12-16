import { useRef, useState, type DragEvent } from 'react';
import { BdiNumber } from '@/components/common/BdiNumber';
import { CustomSelect } from '@/components/common/CustomSelect';
import { Icon } from '@/components/common/Icon';
import { useSurvey } from '@/context/SurveyContext';
import { COLLEGES } from '@/data/constants';
import { tCourseName, tInstructorName } from '@/i18n/dataTranslations';
import { formatScore } from '@/utils/formatters';
import { fetchGoogleFormResponses } from '@/utils/googleSheetsSync';
import { getCollegeLevels } from '@/utils/surveyHelpers';
import {
  downloadSampleSurveyExcel,
  parseSurveyWorkbook,
  type ImportPreviewResult,
} from '@/utils/surveyImporter';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ImportModal({ isOpen, onClose }: ImportModalProps) {
  const {
    importSubjects,
    clearImportedSubjects,
    importedCount,
    googleFormConfig,
    connectGoogleForm,
    disconnectGoogleForm,
    settings,
    lang,
    t,
  } = useSurvey();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [tab, setTab] = useState<'file' | 'google'>('file');
  const [college, setCollege] = useState('cs');
  const [level, setLevel] = useState(2);
  const [subjectName, setSubjectName] = useState('');
  const [instructor, setInstructor] = useState('');
  const [enrolled, setEnrolled] = useState(0);
  const [googleUrl, setGoogleUrl] = useState(googleFormConfig?.url ?? '');
  const [isDragging, setIsDragging] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<ImportPreviewResult | null>(null);

  if (!isOpen) return null;

  const collegeLevels = getCollegeLevels(college, lang);
  const clampedLevel = Math.min(level, Math.max(0, collegeLevels.length - 1));

  const processFile = async (file: File) => {
    setError(null);
    setPreview(null);
    try {
      const buffer = await file.arrayBuffer();
      const fallbackCourse =
        lang === 'en' ? 'Imported Course' : 'مقرر مستورد جديد';
      const fallbackInstructor =
        lang === 'en' ? 'Faculty Member' : 'هيئة التدريس';

      const result = await parseSurveyWorkbook(buffer, {
        college,
        level: clampedLevel,
        subjectName:
          subjectName.trim() || file.name.replace(/\.[^.]+$/, '') || fallbackCourse,
        instructor: instructor.trim() || fallbackInstructor,
        enrolled,
      });
      setPreview(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === 'en'
            ? 'Failed to parse the selected file.'
            : 'تعذر قراءة الملف المحدد.'
      );
    }
  };

  const handleConnectGoogle = async () => {
    setError(null);
    setPreview(null);
    setIsConnecting(true);
    try {
      const defaults = {
        college,
        level: clampedLevel,
        subjectName:
          subjectName.trim() ||
          (lang === 'en' ? 'Google Form Survey' : 'استبيان Google Form مباشر'),
        instructor:
          instructor.trim() ||
          (lang === 'en' ? 'Faculty Member' : 'هيئة التدريس'),
        enrolled,
      };
      const result = await fetchGoogleFormResponses(googleUrl, defaults);
      connectGoogleForm({ url: googleUrl.trim(), ...defaults }, result.subjects);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === 'en'
            ? 'Failed to connect to Google Sheet URL.'
            : 'تعذر الاتصال برابط Google Sheets.'
      );
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) void processFile(file);
  };

  const handleConfirm = () => {
    if (!preview) return;
    importSubjects(preview.subjects);
    setPreview(null);
    onClose();
  };

  return (
    <div
      className="ud-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={t.importModalTitle}
    >
      <div className="ud-modal">
        <div className="ud-modal-head">
          <div>
            <h2 className="ud-h">{t.importModalTitle}</h2>
            <p className="ud-p">{t.importModalSub}</p>
          </div>
          <button
            type="button"
            className="ud-icon-btn"
            onClick={onClose}
            aria-label={t.cancelBtn}
          >
            <Icon name="x" />
          </button>
        </div>

        {/* تبويبا الاستيراد: ملف Excel/CSV أو ربط مباشر بـ Google Forms */}
        <div className="ud-modal-tabs">
          <button
            type="button"
            className={`ud-chip-btn${tab === 'file' ? ' is-active-blue' : ''}`}
            onClick={() => {
              setTab('file');
              setError(null);
            }}
          >
            <Icon name="upload" />
            <span>{t.tabFileUpload}</span>
          </button>
          <button
            type="button"
            className={`ud-chip-btn${tab === 'google' ? ' is-active-blue' : ''}`}
            onClick={() => {
              setTab('google');
              setError(null);
            }}
          >
            <Icon name="link" />
            <span>{t.tabGoogleForm}</span>
          </button>
        </div>

        <div className="ud-modal-body">
          <div className="ud-import-defaults">
            <div className="ud-field">
              <span>{t.defaultCollege}</span>
              <CustomSelect
                value={college}
                options={COLLEGES.map((c) => ({
                  value: c.id,
                  label: lang === 'en' ? c.nameEn : c.name,
                }))}
                onChange={(nextCollege) => {
                  setCollege(nextCollege);
                  const nextLevels = getCollegeLevels(nextCollege, lang);
                  setLevel((prev) => Math.min(prev, nextLevels.length - 1));
                }}
                ariaLabel={t.defaultCollege}
              />
            </div>
            <div className="ud-field">
              <span>{t.defaultLevel}</span>
              <CustomSelect
                value={String(clampedLevel)}
                options={collegeLevels.map((l, idx) => ({
                  value: String(idx),
                  label: l,
                }))}
                onChange={(val) => setLevel(Number(val))}
                ariaLabel={t.defaultLevel}
              />
            </div>
            <label className="ud-field">
              <span>{t.defaultCourseName}</span>
              <input
                type="text"
                placeholder={lang === 'en' ? 'e.g. Cloud Computing' : 'مثلاً: الحوسبة السحابية'}
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
              />
            </label>
            <label className="ud-field">
              <span>{t.defaultInstructor}</span>
              <input
                type="text"
                placeholder={lang === 'en' ? 'Dr. Ahmed Mostafa' : 'د. أحمد مصطفى'}
                value={instructor}
                onChange={(e) => setInstructor(e.target.value)}
              />
            </label>
            <label className="ud-field">
              <span>{t.defaultEnrolled}</span>
              <input
                type="number"
                min={1}
                required
                aria-required="true"
                value={enrolled}
                onChange={(e) => setEnrolled(Number(e.target.value) || 0)}
              />
            </label>
          </div>

          {tab === 'file' ? (
            <>
              <div
                className={`ud-dropzone${isDragging ? ' is-dragging' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  hidden
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void processFile(f);
                  }}
                />
                <Icon name="upload" className="ud-drop-ic" />
                <strong>{t.dropzoneTitle}</strong>
                <span>{t.dropzoneSub}</span>
              </div>

              <div className="ud-import-helpers">
                <button
                  type="button"
                  className="ud-btn"
                  onClick={() => void downloadSampleSurveyExcel()}
                >
                  <Icon name="down" />
                  <span>{t.downloadSampleBtn}</span>
                </button>

                {importedCount > 0 ? (
                  <button
                    type="button"
                    className="ud-btn is-danger-outline"
                    onClick={() => {
                      clearImportedSubjects();
                      setPreview(null);
                    }}
                  >
                    <Icon name="trash" />
                    <span>
                      {t.clearImportedBtn} (<BdiNumber value={importedCount} />)
                    </span>
                  </button>
                ) : null}
              </div>
            </>
          ) : (
            <div className="ud-google-box">
              <div className="ud-google-guide">
                <strong>{t.googleFormGuideTitle}</strong>
                <ol>
                  {t.googleFormGuideSteps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>

              <label className="ud-field">
                <span>{t.googleFormUrlLabel}</span>
                <input
                  type="url"
                  dir="ltr"
                  placeholder={t.googleFormUrlPlaceholder}
                  value={googleUrl}
                  onChange={(e) => setGoogleUrl(e.target.value)}
                />
              </label>

              {googleFormConfig ? (
                <div className="ud-detect">
                  <span>
                    {t.googleFormConnectedInfo(
                      googleFormConfig.url,
                      googleFormConfig.lastSyncedAt
                    )}
                  </span>
                </div>
              ) : null}

              <div className="ud-import-helpers">
                <button
                  type="button"
                  className="ud-btn is-dark"
                  disabled={!googleUrl.trim() || isConnecting}
                  onClick={() => void handleConnectGoogle()}
                >
                  <Icon name="link" />
                  <span>
                    {isConnecting ? t.connectingGoogleBtn : t.connectGoogleFormBtn}
                  </span>
                </button>

                {googleFormConfig ? (
                  <button
                    type="button"
                    className="ud-btn is-danger-outline"
                    onClick={disconnectGoogleForm}
                  >
                    <Icon name="trash" />
                    <span>{t.disconnectGoogleBtn}</span>
                  </button>
                ) : null}
              </div>
            </div>
          )}

          {error ? (
            <div className="ud-alert">
              <Icon name="alert" />
              <span>{error}</span>
            </div>
          ) : null}

          {preview ? (
            <div className="ud-preview-box">
              <div className="ud-sech">
                <strong>{t.previewHeading}</strong>
                <span className="ud-pill is-pos">
                  <BdiNumber value={preview.totalRows} /> {t.responsesBadge}
                </span>
              </div>
              <p className="ud-p">
                {t.previewSummary(
                  preview.detectedRatingColumns,
                  preview.detectedOpenColumns,
                  preview.subjects.length
                )}
              </p>
              {preview.warnings.length > 0 ? (
                <ul className="ud-p ud-import-warnings">
                  {preview.warnings.map((warning, index) => <li key={index}>{warning}</li>)}
                </ul>
              ) : null}

              <ul className="ud-preview-list">
                {preview.subjects.map((sub) => (
                  <li key={sub.id}>
                    <span>
                      <b>{tCourseName(sub.name, lang)}</b> —{' '}
                      {tInstructorName(sub.instructor, lang)} ({sub.sections.length}{' '}
                      {lang === 'en' ? 'sections' : 'أقسام'}،{' '}
                      {sub.comments.length} {t.commentUnit})
                    </span>
                    <span
                      className={`ud-grade${
                        sub.mean < settings.threshold ? ' is-bad' : ''
                      }`}
                    >
                      <BdiNumber value={formatScore(sub.mean)} /> / 5
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        <div className="ud-modal-foot">
          <button type="button" className="ud-btn" onClick={onClose}>
            {t.cancelBtn}
          </button>
          {tab === 'file' ? (
            <button
              type="button"
              className="ud-btn is-dark"
              disabled={!preview}
              onClick={handleConfirm}
            >
              <Icon name="check" />
              <span>{t.confirmImportBtn}</span>
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
