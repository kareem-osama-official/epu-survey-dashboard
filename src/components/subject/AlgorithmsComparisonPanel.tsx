import { useMemo, useState } from 'react';
import {
  backtrackingKnapsack,
  dpKnapsack,
  greedyKnapsack,
  type KnapItem,
} from '@/algorithms';
import {
  createInitialPlannerState,
  runAllPlanners,
  SECTION_IDS,
} from '@/ai/search/improvementPlanner';
import { QUALITY_INTERVENTIONS } from '@/data/interventions';
import type { Subject } from '@/types/survey';
import { formatScore } from '@/utils/formatters';
import { useSurvey } from '@/context/SurveyContext';

interface AlgorithmsComparisonPanelProps {
  subject: Subject;
}

export function AlgorithmsComparisonPanel({ subject }: AlgorithmsComparisonPanelProps) {
  const { lang, settings } = useSurvey();
  const [budget, setBudget] = useState(20);
  const safeBudget = Math.min(60, Math.max(5, Math.round(budget || 5)));

  const data = useMemo(() => {
    const initial = createInitialPlannerState(subject);
    const planners = runAllPlanners(initial, QUALITY_INTERVENTIONS, settings.threshold);
    const byId = new Map(QUALITY_INTERVENTIONS.map((item) => [item.id, item]));
    const items: KnapItem[] = QUALITY_INTERVENTIONS.map((item) => {
      const current = initial.sectionMeans[item.targetSection];
      const gain = (Math.min(5, current + item.effect) - current) / SECTION_IDS.length;
      return { id: item.id, weight: item.costHours, value: Math.round(gain * 1000) };
    });
    const variants = [
      { name: lang === 'en' ? 'Greedy' : 'جشع', result: greedyKnapsack(items, safeBudget) },
      { name: lang === 'en' ? 'Dynamic programming' : 'برمجة ديناميكية', result: dpKnapsack(items, safeBudget) },
      { name: lang === 'en' ? 'Backtracking' : 'تراجع', result: backtrackingKnapsack(items, safeBudget) },
    ];
    return {
      planners,
      variants: variants.map(({ name, result }) => {
        const projected = { ...initial.sectionMeans };
        result.chosen.forEach(({ id }) => {
          const item = byId.get(id);
          if (item) projected[item.targetSection] = Math.min(5, projected[item.targetSection] + item.effect);
        });
        const average = SECTION_IDS.reduce((sum, id) => sum + projected[id], 0) / SECTION_IDS.length;
        return { name, hours: result.totalWeight, average };
      }),
    };
  }, [subject, settings.threshold, safeBudget, lang]);

  const plannerName: Record<string, string> = {
    bfs: 'BFS',
    dfs: 'DFS',
    ucs: 'UCS',
    greedy: lang === 'en' ? 'Greedy' : 'جشع',
    astar: 'A*',
  };

  return (
    <section className="ud-panel ud-algorithms-panel">
      <div className="ud-sech">
        <div>
          <h2 className="ud-h">{lang === 'en' ? 'Algorithm comparison' : 'مقارنة الخوارزميات'}</h2>
          <p className="ud-p">{lang === 'en' ? 'All search methods use the same intervention plan and target.' : 'تستخدم طرق البحث خطة التدخلات والهدف نفسيهما.'}</p>
        </div>
      </div>
      <div className="ud-algorithms-table-wrap">
        <table className="ud-algorithms-table">
          <thead><tr>
            <th>{lang === 'en' ? 'Search' : 'البحث'}</th>
            <th>{lang === 'en' ? 'Nodes expanded' : 'العقد الموسعة'}</th>
            <th>{lang === 'en' ? 'Cost (hours)' : 'التكلفة (ساعات)'}</th>
            <th>{lang === 'en' ? 'Expected average' : 'المتوسط المتوقع'}</th>
          </tr></thead>
          <tbody>{data.planners.map((result) => <tr key={result.algorithm}>
            <th scope="row">{plannerName[result.algorithm] ?? result.algorithm}</th>
            <td>{result.nodesExpanded}</td>
            <td>{result.found ? result.totalCost : '—'}</td>
            <td>{result.found ? formatScore(result.finalMean) : '—'}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <div className="ud-knapsack-head">
        <h3>{lang === 'en' ? 'Knapsack variants' : 'طرق الحقيبة'}</h3>
        <label className="ud-knapsack-input-wrap">
          <span>{lang === 'en' ? 'Hour budget' : 'ميزانية الساعات'}</span>
          <input type="number" className="ud-budget-input" min={5} max={60} step={1} value={budget}
            onChange={(event) => setBudget(Math.min(60, Math.max(5, Number(event.target.value) || 5)))} />
        </label>
      </div>
      <div className="ud-algorithms-table-wrap">
        <table className="ud-algorithms-table">
          <thead><tr>
            <th>{lang === 'en' ? 'Method' : 'الخوارزمية'}</th>
            <th>{lang === 'en' ? 'Cost (hours)' : 'التكلفة (ساعات)'}</th>
            <th>{lang === 'en' ? 'Expected average' : 'المتوسط المتوقع'}</th>
          </tr></thead>
          <tbody>{data.variants.map((result) => <tr key={result.name}>
            <th scope="row">{result.name}</th><td>{result.hours} / {safeBudget}</td><td>{formatScore(result.average)}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <p className="ud-astar-note">{lang === 'en'
        ? 'Chapters 6 and 7 provide related search and knapsack topics; these rows are implementation comparisons, not claims of a one-to-one reproduction of every chapter algorithm.'
        : 'الفصلان 6 و7 يعرضان موضوعات مرتبطة بالبحث والحقيبة؛ هذه مقارنة تنفيذية ولا تدّعي مطابقة كل صف لخوارزمية بعينها في الكتاب.'}</p>
    </section>
  );
}
