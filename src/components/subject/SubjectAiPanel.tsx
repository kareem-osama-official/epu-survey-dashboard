import { useMemo, useState } from 'react';
import { factKey, QUALITY_RULES } from '@/ai/knowledgeBase';
import {
  courseMean,
  createInitialPlannerState,
  runAllPlanners,
  SECTION_IDS,
} from '@/ai/search/improvementPlanner';
import { backtrackingKnapsack, dpKnapsack, greedyKnapsack, type KnapItem } from '@/algorithms';
import { BdiNumber } from '@/components/common/BdiNumber';
import { Icon } from '@/components/common/Icon';
import { useSurvey } from '@/context/SurveyContext';
import { QUALITY_INTERVENTIONS, type Intervention } from '@/data/interventions';
import { tSectionShortName } from '@/i18n/dataTranslations';
import type { Subject, SubjectAiReport } from '@/types/survey';
import { formatScore } from '@/utils/formatters';

interface SubjectAiPanelProps {
  subject: Subject;
  subjectId: string;
  report: SubjectAiReport;
}

export function SubjectAiPanel({ subject, subjectId, report }: SubjectAiPanelProps) {
  const { addActionPlan, actionPlans, notify, lang, t, settings } = useSurvey();
  const [hoursBudget, setHoursBudget] = useState<number>(20);

  const clampedBudget = Math.min(60, Math.max(5, Math.round(hoursBudget || 5)));

  const knapsackPlan = useMemo(() => {
    const baseState = createInitialPlannerState(subject);
    const itemsById = new Map<string, Intervention>();
    const items: KnapItem[] = QUALITY_INTERVENTIONS.map((it) => {
      itemsById.set(it.id, it);
      const curSec = baseState.sectionMeans[it.targetSection] ?? subject.mean;
      const expectedMeanGain =
        (Math.min(5, curSec + it.effect) - curSec) / SECTION_IDS.length;
      return {
        id: it.id,
        weight: it.costHours,
        value: Math.round(expectedMeanGain * 1000),
      };
    });

    const res = dpKnapsack(items, clampedBudget);
    const nextSectionMeans = { ...baseState.sectionMeans };
    const chosenInterventions: Intervention[] = [];

    res.chosen.forEach((entry) => {
      const meta = itemsById.get(entry.id);
      if (meta) {
        chosenInterventions.push(meta);
        nextSectionMeans[meta.targetSection] = Math.min(
          5,
          (nextSectionMeans[meta.targetSection] ?? 0) + meta.effect
        );
      }
    });

    return {
      chosen: chosenInterventions,
      totalWeight: res.totalWeight,
      projectedMean: courseMean({ sectionMeans: nextSectionMeans, applied: [] }),
    };
  }, [subject, clampedBudget]);

  const algorithmComparison = useMemo(() => {
    const state = createInitialPlannerState(subject);
    const planners = runAllPlanners(state, QUALITY_INTERVENTIONS, settings.threshold);
    const items = QUALITY_INTERVENTIONS.map((item) => ({
      id: item.id,
      weight: item.costHours,
      value: Math.round(item.effect * 1000),
    }));
    return {
      planners,
      knapsack: [
        ['Greedy', greedyKnapsack(items, clampedBudget)],
        ['DP', dpKnapsack(items, clampedBudget)],
        ['Backtracking', backtrackingKnapsack(items, clampedBudget)],
      ] as const,
    };
  }, [subject, clampedBudget, settings.threshold]);

  const existingTitles = new Set(
    actionPlans.filter((a) => a.subjectId === subjectId).map((a) => a.title)
  );

  const handleGenerateActions = () => {
    let added = 0;
    report.recommendedActions.forEach((rec) => {
      if (!existingTitles.has(rec.title)) {
        addActionPlan({
          subjectId,
          title: rec.title,
          owner: rec.owner,
          priority: rec.priority,
          source: 'ai',
        });
        added++;
      }
    });
    if (added > 0) {
      notify(
        lang === 'en'
          ? `Added ${added} AI recommendation(s) to the Action Plan.`
          : `تمت إضافة ${added} توصية من الذكاء الاصطناعي إلى خطة التحسين.`
      );
    } else {
      notify(
        lang === 'en'
          ? 'All AI recommendations are already in the Action Plan.'
          : 'كل التوصيات المقترحة مضافة بالفعل إلى خطة التحسين.'
      );
    }
  };

  const riskClass =
    report.riskTier === 'high'
      ? 'is-neg'
      : report.riskTier === 'medium'
        ? 'is-mid'
        : 'is-pos';

  return (
    <section className="ud-panel ud-ai-panel">
      <div className="ud-sech">
        <div className="ud-ai-title">
          <span className="ud-ai-icon">
            <Icon name="sparkles" />
          </span>
          <div>
            <h2 className="ud-h">{t.aiPanelTitle}</h2>
            <p className="ud-p">{t.aiPanelSub}</p>
          </div>
        </div>

        <div className="ud-ai-risk">
          <span className={`ud-pill ${riskClass}`}>
            {t.riskIndexLabel}: {report.riskLabel} (<BdiNumber value={report.riskScore} />/100)
          </span>
        </div>
      </div>

      <p className="ud-ai-summary">{report.executiveSummary}</p>

      <div className="ud-ai-box">
        <h3>مقارنة الخوارزميات</h3>
        <ul className="ud-ai-ol">
          {algorithmComparison.planners.map((result) => (
            <li key={result.algorithm}>{result.algorithm.toUpperCase()}: {result.nodesExpanded} عقدة، تكلفة {result.totalCost} ساعة</li>
          ))}
        </ul>
        <ul className="ud-ai-ol">
          {algorithmComparison.knapsack.map(([name, result]) => (
            <li key={name}>{name}: {result.totalWeight}/{clampedBudget} ساعة، قيمة {result.totalValue}</li>
          ))}
        </ul>
        <p className="ud-astar-note">DP والجشع خارج قائمة الكتاب؛ التراجع على المجموعات هو المسار الوارد في الفصل 6 نحو subset-sum في الفصل 7.</p>
      </div>

      <div className="ud-ai-cols">
        <div className="ud-ai-box is-good">
          <h3>{t.aiStrengthsTitle}</h3>
          <ul>
            {report.strengths.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="ud-ai-box is-warn">
          <h3>{t.aiWeaknessesTitle}</h3>
          {report.weaknesses.length > 0 ? (
            <ul>
              {report.weaknesses.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="ud-p">{t.aiNoWeaknesses}</p>
          )}
        </div>

        <div className="ud-ai-box is-root">
          <h3>{t.aiRootCausesTitle}</h3>
          <ul>
            {report.rootCauses.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="ud-ai-cols ud-ai-cols-two">
        <div className="ud-ai-box is-root">
          <h3>{t.aiRiskReasoningTitle}</h3>
          {report.reasoning.length > 0 ? (
            <ol className="ud-ai-ol">
              {report.reasoning.map((step, idx) => {
                const rule = QUALITY_RULES.find((r) => r.id === step.ruleId);
                return (
                  <li key={`${step.ruleId}-${idx}`}>
                    <span className="ud-rule-tag">{step.ruleId}</span>{' '}
                    <span>
                      {rule
                        ? lang === 'en'
                          ? rule.descriptionEn
                          : rule.descriptionAr
                        : ''}
                    </span>{' '}
                    <code className="ud-fact-code">{factKey(step.derived)}</code>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="ud-p">{t.aiNoRiskRules}</p>
          )}
        </div>

        <div className="ud-ai-box is-good">
          <h3>{t.aiAStarPlanTitle}</h3>
          {report.plan ? (
            <div className="ud-astar-plan">
              <div className="ud-astar-meta">
                <span className="ud-pill">
                  {t.aiAStarHoursLabel}: <BdiNumber value={report.plan.totalCost} />h
                </span>
                <span className="ud-pill is-pos">
                  {t.aiAStarProjectedMeanLabel}:{' '}
                  <BdiNumber value={formatScore(report.plan.finalMean)} />
                </span>
                <span className="ud-pill">
                  {t.aiAStarNodesLabel}: <BdiNumber value={report.plan.nodesExpanded} />
                </span>
              </div>
              {report.plan.plan.length > 0 ? (
                <ol className="ud-ai-ol">
                  {report.plan.plan.map((item) => (
                    <li key={item.id}>
                      <strong>{lang === 'en' ? item.nameEn : item.nameAr}</strong>{' '}
                      <small className="ud-mut-inline">
                        ({tSectionShortName(item.targetSection, item.targetSection, lang)} · +
                        {item.effect.toFixed(2)} · <BdiNumber value={item.costHours} />h)
                      </small>
                    </li>
                  ))}
                </ol>
              ) : null}
              <p className="ud-astar-note">{t.aiAStarEstimatesNote}</p>
            </div>
          ) : (
            <p className="ud-p">{t.aiAStarAboveThreshold}</p>
          )}

          <div className="ud-knapsack-box">
            <div className="ud-knapsack-head">
              <h4>{t.knapsackBudgetTitle}</h4>
              <label className="ud-knapsack-input-wrap">
                <span>{t.knapsackBudgetHoursLabel}:</span>
                <input
                  type="number"
                  className="ud-budget-input"
                  min={5}
                  max={60}
                  step={1}
                  value={hoursBudget}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!Number.isNaN(val)) {
                      setHoursBudget(Math.min(60, Math.max(5, val)));
                    }
                  }}
                />
              </label>
            </div>
            <p className="ud-astar-note">{t.knapsackDiffNote}</p>

            <div className="ud-astar-meta">
              <span className="ud-pill">
                {t.aiAStarHoursLabel}:{' '}
                <BdiNumber value={`${knapsackPlan.totalWeight}/${clampedBudget}h`} />
              </span>
              <span className="ud-pill is-pos">
                {t.aiAStarProjectedMeanLabel}:{' '}
                <BdiNumber value={formatScore(knapsackPlan.projectedMean)} />
              </span>
            </div>

            {knapsackPlan.chosen.length > 0 ? (
              <ol className="ud-ai-ol">
                {knapsackPlan.chosen.map((item) => (
                  <li key={item.id}>
                    <strong>{lang === 'en' ? item.nameEn : item.nameAr}</strong>{' '}
                    <small className="ud-mut-inline">
                      ({tSectionShortName(item.targetSection, item.targetSection, lang)} · +
                      {item.effect.toFixed(2)} · <BdiNumber value={item.costHours} />h)
                    </small>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="ud-p">{t.knapsackNoFit}</p>
            )}
          </div>
        </div>
      </div>

      <div className="ud-ai-box ud-learning-box">
        <div className="ud-knapsack-head">
          <div>
            <h3>{t.aiLearningTitle}</h3>
            <p className="ud-astar-note">{t.aiLearningSub}</p>
          </div>
          <div className="ud-astar-meta">
            <span className="ud-pill">
              {t.aiLearningTransitionsLabel}:{' '}
              <BdiNumber value={report.learning.observedTransitions} />
            </span>
            <span className="ud-pill is-pos">
              {t.aiLearningTopLeverageLabel}:{' '}
              {tSectionShortName(
                report.learning.topLearnedSection,
                report.learning.topLearnedSection,
                lang
              )}{' '}
              (×<BdiNumber value={report.learning.learnedMultiplier.toFixed(2)} />)
            </span>
          </div>
        </div>
        <ul>
          <li>{lang === 'en' ? report.learning.criticNoteEn : report.learning.criticNoteAr}</li>
          <li>{lang === 'en' ? report.learning.learningNoteEn : report.learning.learningNoteAr}</li>
          <li>
            {lang === 'en'
              ? report.learning.exploratoryActionEn
              : report.learning.exploratoryActionAr}
          </li>
        </ul>
      </div>

      <div className="ud-ai-actions-bar no-print">
        <button
          type="button"
          className="ud-btn is-dark"
          onClick={handleGenerateActions}
        >
          <Icon name="sparkles" />
          <span>{t.generateAiPlanBtn}</span>
        </button>
      </div>
    </section>
  );
}
