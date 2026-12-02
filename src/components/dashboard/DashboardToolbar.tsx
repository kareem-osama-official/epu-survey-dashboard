import { useState } from 'react';
import { BdiNumber } from '@/components/common/BdiNumber';
import { CustomSelect } from '@/components/common/CustomSelect';
import { Icon } from '@/components/common/Icon';
import { useSurvey } from '@/context/SurveyContext';
import type { SortOption, Subject } from '@/types/survey';
import { exportSubjectsToExcel } from '@/utils/exporters';

interface DashboardToolbarProps {
  visibleSubjects: Subject[];
}

export function DashboardToolbar({ visibleSubjects }: DashboardToolbarProps) {
  const { filters, setFilters, settings, updateSettings, notify, lang, t } =
    useSurvey();
  const [exportingExcel, setExportingExcel] = useState(false);

  const sortOptions = [
    { value: 'mean_desc', label: t.sortOptions.mean_desc },
    { value: 'mean_asc', label: t.sortOptions.mean_asc },
    { value: 'participation_desc', label: t.sortOptions.participation_desc },
    { value: 'polarization_desc', label: t.sortOptions.polarization_desc },
    { value: 'trend_desc', label: t.sortOptions.trend_desc },
  ];

  const handleExport = async () => {
    if (visibleSubjects.length === 0 || exportingExcel) return;
    setExportingExcel(true);
    try {
      await exportSubjectsToExcel(
        visibleSubjects,
        `EPU_Survey_${filters.college}_Year${filters.level + 1}`,
        settings.threshold,
        lang
      );
      notify(
        lang === 'en'
          ? 'Exported styled Excel workbook successfully.'
          : 'تم تصدير ملف Excel المنسق بنجاح.'
      );
    } finally {
      setExportingExcel(false);
    }
  };

  return (
    <section className="ud-toolbar" aria-label={t.sortLabel}>
      <div className="ud-search-box">
        <Icon name="search" className="ud-search-ic" />
        <input
          type="search"
          placeholder={t.searchPlaceholder}
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          aria-label={t.searchPlaceholder}
        />
      </div>

      <div className="ud-toolbar-controls">
        <CustomSelect
          value={filters.sortBy}
          options={sortOptions}
          onChange={(val) =>
            setFilters({ ...filters, sortBy: val as SortOption })
          }
          ariaLabel={t.sortLabel}
          className="ud-sort-csel"
        />

        <button
          type="button"
          className={`ud-chip-btn${filters.onlyAlerted ? ' is-active' : ''}`}
          onClick={() =>
            setFilters({ ...filters, onlyAlerted: !filters.onlyAlerted })
          }
        >
          <Icon name="bell" />
          <span>{t.onlyAlertedBtn}</span>
        </button>

        <label className="ud-inline-thr">
          <span>
            {t.thresholdShort}:{' '}
            <b>
              <BdiNumber value={settings.threshold.toFixed(2)} />
            </b>
          </span>
          <input
            type="range"
            min={2.5}
            max={4.5}
            step={0.1}
            value={settings.threshold}
            onChange={(e) => updateSettings({ threshold: Number(e.target.value) })}
            aria-label={t.thresholdSettingTitle}
          />
        </label>

        <button
          type="button"
          className="ud-btn"
          disabled={visibleSubjects.length === 0 || exportingExcel}
          onClick={() => void handleExport()}
        >
          <Icon name="down" />
          <span>{t.exportExcelBtn}</span>
        </button>
      </div>
    </section>
  );
}
