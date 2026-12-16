import { useState } from 'react';
import { analyzeCommentsTopics } from '@/ai/commentAnalytics';
import { BdiNumber } from '@/components/common/BdiNumber';
import { Icon } from '@/components/common/Icon';
import { useSurvey } from '@/context/SurveyContext';
import {
  tCommentText,
  tQuestionText,
  tTopicLabel,
} from '@/i18n/dataTranslations';
import type { Comment, Question, SentimentTone } from '@/types/survey';
import { formatScore } from '@/utils/formatters';
import { getCommentCountsByTone } from '@/utils/surveyHelpers';

interface CommentsPanelProps {
  comments: Comment[];
  bestQuestion?: Question;
  worstQuestion?: Question;
}

type ToneFilter = 'all' | SentimentTone;

export function CommentsPanel({
  comments,
  bestQuestion,
  worstQuestion,
}: CommentsPanelProps) {
  const { lang, t } = useSurvey();
  const [toneFilter, setToneFilter] = useState<ToneFilter>('all');
  const [query, setQuery] = useState('');

  const toneCounts = getCommentCountsByTone(comments);
  const topics = analyzeCommentsTopics(comments).map((tp) => ({
    ...tp,
    label: tTopicLabel(tp.id, tp.label, lang),
  }));

  const visibleComments = comments.filter((comment) => {
    if (toneFilter !== 'all' && comment.tone !== toneFilter) return false;
    const translated = tCommentText(comment.text, lang);
    const q = query.trim().toLowerCase();
    if (
      q &&
      !comment.text.toLowerCase().includes(q) &&
      !translated.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  return (
    <section className="ud-panel">
      <div className="ud-sech">
        <h2 className="ud-h">{t.commentsTitle}</h2>
        <span className="ud-pill">
          <BdiNumber value={comments.length} /> {t.commentUnit}
        </span>
      </div>

      {bestQuestion && worstQuestion ? (
        <p className="ud-p">
          {t.bestWorstSummary(
            tQuestionText(bestQuestion.text, lang),
            formatScore(bestQuestion.mean),
            tQuestionText(worstQuestion.text, lang),
            formatScore(worstQuestion.mean)
          )}
        </p>
      ) : null}

      {topics.length > 0 ? (
        <div className="ud-topic-cloud">
          <span className="ud-topic-heading">{t.topicsNlpLabel}</span>
          {topics.map((topic) => (
            <span
              key={topic.id}
              className={`ud-topic-chip${
                topic.negativeCount > topic.positiveCount ? ' is-neg' : ''
              }`}
            >
              {topic.label} · <BdiNumber value={topic.totalCount} />
              {topic.negativeCount > 0 ? (
                <small>
                  (<BdiNumber value={topic.negativeCount} /> {t.negativeShort})
                </small>
              ) : null}
            </span>
          ))}
        </div>
      ) : null}

      <div className="ud-comments-controls no-print">
        <div className="ud-tones">
          <button
            type="button"
            className={`ud-pill ud-pill-btn${toneFilter === 'all' ? ' is-selected' : ''}`}
            onClick={() => setToneFilter('all')}
          >
            {t.filterAll} <BdiNumber value={comments.length} />
          </button>
          <button
            type="button"
            className={`ud-pill ud-pill-btn is-pos${
              toneFilter === 'pos' ? ' is-selected' : ''
            }`}
            onClick={() => setToneFilter('pos')}
          >
            {t.filterPos} <BdiNumber value={toneCounts.pos} />
          </button>
          <button
            type="button"
            className={`ud-pill ud-pill-btn is-mid${
              toneFilter === 'mid' ? ' is-selected' : ''
            }`}
            onClick={() => setToneFilter('mid')}
          >
            {t.filterMid} <BdiNumber value={toneCounts.mid} />
          </button>
          <button
            type="button"
            className={`ud-pill ud-pill-btn is-neg${
              toneFilter === 'neg' ? ' is-selected' : ''
            }`}
            onClick={() => setToneFilter('neg')}
          >
            {t.filterNeg} <BdiNumber value={toneCounts.neg} />
          </button>
        </div>

        <div className="ud-search-mini">
          <Icon name="search" />
          <input
            type="search"
            placeholder={t.searchCommentsPlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={t.searchCommentsPlaceholder}
          />
        </div>
      </div>

      {visibleComments.length > 0 ? (
        <ul className="ud-comments">
          {visibleComments.map((comment, index) => (
            <li key={index} className={`is-${comment.tone}`}>
              {tCommentText(comment.text, lang)}
            </li>
          ))}
        </ul>
      ) : (
        <p className="ud-p ud-empty-inline">{t.noCommentsMatch}</p>
      )}
    </section>
  );
}
