import { useState, type FormEvent } from 'react';
import { BdiNumber } from '@/components/common/BdiNumber';
import { CustomSelect } from '@/components/common/CustomSelect';
import { Icon } from '@/components/common/Icon';
import { useSurvey } from '@/context/SurveyContext';
import type { ActionPriority } from '@/types/survey';

interface ActionPlanPanelProps {
  subjectId: string;
}

export function ActionPlanPanel({ subjectId }: ActionPlanPanelProps) {
  const {
    actionPlans,
    addActionPlan,
    cycleActionStatus,
    deleteActionPlan,
    lang,
    t,
  } = useSurvey();

  const [title, setTitle] = useState('');
  const [owner, setOwner] = useState('');
  const [priority, setPriority] = useState<ActionPriority>('high');

  const subjectActions = actionPlans.filter((item) => item.subjectId === subjectId);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    addActionPlan({
      subjectId,
      title: title.trim(),
      owner:
        owner.trim() ||
        (lang === 'en' ? 'Quality Assurance Unit' : 'وحدة ضمان الجودة'),
      priority,
      source: 'manual',
    });
    setTitle('');
    setOwner('');
  };

  return (
    <section className="ud-panel">
      <div className="ud-sech">
        <div>
          <h2 className="ud-h">{t.actionPlanTitle}</h2>
          <p className="ud-p">{t.actionPlanSub}</p>
        </div>
        <span className="ud-pill">
          <BdiNumber value={subjectActions.length} /> {t.actionItemUnit}
        </span>
      </div>

      <form className="ud-action-form" onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder={t.actionPlaceholder}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <input
          type="text"
          placeholder={t.actionOwnerPlaceholder}
          value={owner}
          onChange={(e) => setOwner(e.target.value)}
        />
        <CustomSelect
          value={priority}
          options={[
            { value: 'high', label: t.priorityLabels.high },
            { value: 'medium', label: t.priorityLabels.medium },
            { value: 'low', label: t.priorityLabels.low },
          ]}
          onChange={(val) => setPriority(val as ActionPriority)}
          ariaLabel={t.priorityLabels[priority]}
        />
        <button type="submit" className="ud-btn is-dark">
          <Icon name="plus" />
          <span>{t.addActionBtn}</span>
        </button>
      </form>

      {subjectActions.length > 0 ? (
        <ul className="ud-action-list">
          {subjectActions.map((item) => (
            <li key={item.id} className={`ud-action-item is-${item.status}`}>
              <div className="ud-action-main">
                <div className="ud-action-badges">
                  <span className={`ud-mini-badge is-${item.priority}`}>
                    {t.priorityLabels[item.priority]}
                  </span>
                  {item.source === 'ai' ? (
                    <span className="ud-mini-badge is-ai">{t.aiSuggestedBadge}</span>
                  ) : null}
                  <span className="ud-action-owner">
                    {t.responsiblePrefix}: {item.owner}
                  </span>
                </div>
                <p className="ud-action-text">{item.title}</p>
              </div>

              <div className="ud-action-btns">
                <button
                  type="button"
                  className={`ud-status-btn is-${item.status}`}
                  onClick={() => cycleActionStatus(item.id)}
                >
                  {t.statusLabels[item.status]}
                </button>
                <button
                  type="button"
                  className="ud-icon-btn"
                  onClick={() => deleteActionPlan(item.id)}
                  aria-label={t.deleteActionAria}
                >
                  <Icon name="trash" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="ud-p ud-empty-inline">{t.actionEmpty}</p>
      )}
    </section>
  );
}
