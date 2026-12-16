import { Fragment, useEffect, useState, type FormEvent } from 'react';
import { generateUniversityExecutiveInsights } from '@/ai/analyticsEngine';
import { askGeminiAboutSurveys } from '@/ai/geminiClient';
import { askPythonAboutSurveys } from '@/ai/pythonAiClient';
import { BdiNumber } from '@/components/common/BdiNumber';
import { Icon } from '@/components/common/Icon';
import { useSurvey } from '@/context/SurveyContext';
import type { AiChatMessage } from '@/types/survey';
import { formatCurrentTime, formatScore } from '@/utils/formatters';

/** عرض النص المنسق مع تحويل علامات **...** إلى خط عريض آمن بدون HTML خام */
function renderFormattedMessage(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

export function AiAdvisorPage() {
  const { accessibleSubjects, settings, updateSettings, lang, t } = useSurvey();
  const insights = generateUniversityExecutiveInsights(
    accessibleSubjects,
    settings.threshold,
    lang
  );

  const [messages, setMessages] = useState<AiChatMessage[]>(() => [
    {
      id: 'welcome',
      sender: 'assistant',
      engineLabel: t.aiLocalShort,
      timestamp: formatCurrentTime(),
      text: t.aiWelcomeMsg(accessibleSubjects.length, insights.totalRespondents),
    },
  ]);

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0]?.id === 'welcome') {
        return [
          {
            ...prev[0],
            engineLabel: t.aiLocalShort,
            text: t.aiWelcomeMsg(accessibleSubjects.length, insights.totalRespondents),
          },
        ];
      }
      return prev;
    });
  }, [lang, accessibleSubjects.length, insights.totalRespondents, t]);

  const sendQuestion = async (rawText: string) => {
    const question = rawText.trim();
    if (!question || isLoading) return;

    const userMsg: AiChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      timestamp: formatCurrentTime(),
      text: question,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      let answer: string;
      let engineLabel: string;

      if (settings.aiMode === 'gemini' && settings.geminiApiKey.trim()) {
        try {
          answer = await askGeminiAboutSurveys(
            settings.geminiApiKey,
            question,
            accessibleSubjects,
            settings.threshold,
            lang
          );
          engineLabel = t.aiGeminiShort;
        } catch (err) {
          const fallback = await askPythonAboutSurveys(
            question,
            accessibleSubjects,
            settings.threshold,
            lang
          );
          const errMsg = err instanceof Error ? err.message : 'Connection error';
          answer =
            lang === 'en'
              ? `⚠️ Google assistant unavailable (${errMsg}). Switched to the local assistant:\n\n${fallback}`
              : `⚠️ تعذر الاتصال بالمساعد عبر الإنترنت (${errMsg})، تم التحويل تلقائيًا إلى المساعد المحلي:\n\n${fallback}`;
          engineLabel = t.aiLocalShort;
        }
      } else {
        answer = await askPythonAboutSurveys(
          question,
          accessibleSubjects,
          settings.threshold,
          lang
        );
        engineLabel = t.aiLocalShort;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: 'assistant',
          text: answer,
          engineLabel,
          timestamp: formatCurrentTime(),
        },
      ]);
    } catch (err) {
      const errorText = err instanceof Error ? err.message : 'Local AI request failed.';
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: 'assistant',
          text: lang === 'en'
            ? `⚠️ Local Python assistant unavailable: ${errorText}`
            : `⚠️ تعذر تشغيل المساعد المحلي ببايثون: ${errorText}`,
          engineLabel: t.aiLocalShort,
          timestamp: formatCurrentTime(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void sendQuestion(input);
  };

  return (
    <>
      <section className="ud-panel ud-gap ud-ai-banner">
        <div className="ud-sech">
          <div className="ud-ai-title">
            <span className="ud-ai-icon">
              <Icon name="sparkles" />
            </span>
            <div>
              <h2 className="ud-h">{t.aiHubTitle}</h2>
              <p className="ud-p">{t.aiHubSub}</p>
            </div>
          </div>

          <div className="ud-ai-toggle">
            <button
              type="button"
              className={`ud-chip-btn${settings.aiMode === 'local' ? ' is-active' : ''}`}
              onClick={() => updateSettings({ aiMode: 'local' })}
            >
              {t.aiOfflineBtn}
            </button>
            <button
              type="button"
              className={`ud-chip-btn${settings.aiMode === 'gemini' ? ' is-active' : ''}`}
              onClick={() => updateSettings({ aiMode: 'gemini' })}
            >
              {t.aiGeminiBtn}
            </button>
          </div>
        </div>

        {settings.aiMode === 'gemini' && !settings.geminiApiKey ? (
          <div className="ud-warn-banner">
            <Icon name="alert" />
            <span>{t.geminiMissingWarn}</span>
          </div>
        ) : null}

        <ul className="ud-ai-exec-list">
          {insights.executiveBullets.map((bullet, idx) => (
            <li key={idx}>{bullet}</li>
          ))}
        </ul>
      </section>

      <div className="ud-two">
        <section className="ud-panel">
          <h2 className="ud-h">{t.topicClusteringTitle}</h2>
          <p className="ud-p">{t.topicClusteringSub}</p>
          <div className="ud-topics-bars">
            {insights.topTopics.map((topic) => {
              const total = topic.totalCount || 1;
              const posPct = Math.round((topic.positiveCount / total) * 100);
              const negPct = Math.round((topic.negativeCount / total) * 100);
              const midPct = Math.max(0, 100 - posPct - negPct);

              return (
                <div key={topic.id} className="ud-topic-row">
                  <div className="ud-topic-head">
                    <b>{topic.label}</b>
                    <div className="ud-topic-stats">
                      <span className="ud-mini-badge is-high">
                        {t.negativeShort} <BdiNumber value={topic.negativeCount} />
                      </span>
                      <span className="ud-mini-badge is-imp">
                        {t.filterPos} <BdiNumber value={topic.positiveCount} />
                      </span>
                      <span className="ud-mini-badge is-muted">
                        <BdiNumber value={topic.totalCount} />
                      </span>
                    </div>
                  </div>
                  <div className="ud-stack ud-topic-stack">
                    <span className="ud-seg s1" style={{ width: `${posPct}%` }} />
                    <span className="ud-seg s3" style={{ width: `${midPct}%` }} />
                    <span className="ud-seg s4" style={{ width: `${negPct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="ud-panel ud-chat-panel">
          <div className="ud-sech">
            <h2 className="ud-h ud-chat-heading">
              <Icon name="chat" />
              <span>{t.askAiTitle}</span>
            </h2>
            <span className="ud-pill">
              {t.overallAvgPill} <BdiNumber value={formatScore(insights.overallMean)} />
            </span>
          </div>

          <div className="ud-chat-prompts">
            {t.suggestedPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                className="ud-prompt-chip"
                onClick={() => void sendQuestion(prompt)}
              >
                {prompt}
              </button>
            ))}
          </div>

          <div className="ud-chat-history">
            {messages.map((msg) => (
              <div key={msg.id} className={`ud-chat-msg is-${msg.sender}`}>
                <div className="ud-chat-meta">
                  <b>{msg.sender === 'user' ? t.youLabel : t.aiAdvisorLabel}</b>
                  {msg.engineLabel ? (
                    <span className="ud-mini-badge is-ai">{msg.engineLabel}</span>
                  ) : null}
                  <small>
                    <BdiNumber value={msg.timestamp} />
                  </small>
                </div>
                <div className="ud-chat-bubble">{renderFormattedMessage(msg.text)}</div>
              </div>
            ))}
            {isLoading ? (
              <div className="ud-chat-msg is-assistant">
                <div className="ud-chat-bubble">{t.aiThinking}</div>
              </div>
            ) : null}
          </div>

          <form className="ud-chat-form" onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder={t.chatPlaceholder}
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button
              type="submit"
              className="ud-btn is-dark"
              disabled={isLoading || !input.trim()}
            >
              <Icon name="send" />
              <span>{t.sendBtn}</span>
            </button>
          </form>
        </section>
      </div>
    </>
  );
}
