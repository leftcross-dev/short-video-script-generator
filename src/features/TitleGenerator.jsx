import { useState } from "react";
import { LANGUAGES, DEFAULT_PROMPTS, langVars } from "../config";
import { callOpenRouter, fillTemplate, resolvePrompt, useGenerate, useModel } from "../lib";
import {
  Card,
  Field,
  inputCls,
  LanguageSelect,
  ModelSelect,
  ErrorBanner,
  SubmitButton,
  EmptyOutput,
  CopyButton,
} from "../ui";

export default function TitleGenerator({ apiKey, settings, setLang }) {
  const [info, setInfo] = useState("");
  const [count, setCount] = useState(5);
  const m = useModel();
  const { loading, error, run } = useGenerate();
  const [titles, setTitles] = useState([]);

  const submit = async (e) => {
    e.preventDefault();
    const n = Math.min(30, Math.max(1, Number(count) || 5));
    const L = LANGUAGES[settings.lang.titles] || LANGUAGES.zh;
    const system = fillTemplate(resolvePrompt(settings.prompts.titles, DEFAULT_PROMPTS.titles), {
      ...langVars(L),
      COUNT: n,
    });
    const result = await run(() =>
      callOpenRouter({
        apiKey,
        model: m.resolved,
        temperature: 1,
        system,
        user: `Please create ${n} hook titles in ${L.name} using the information and elements below:\n\n${info}`,
      })
    );
    if (result) {
      const lines = result
        .split("\n")
        .map((l) => l.replace(/^\s*(?:\d+[.、)）]|[-•*])\s*/, "").trim())
        .filter(Boolean);
      setTitles(lines);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
      <Card title="Title brief" subtitle="Tell the model what the video is about.">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Information / elements to include">
            <textarea
              required
              rows={6}
              className={inputCls}
              placeholder="Product, target audience, pain points, selling points, promotions…"
              value={info}
              onChange={(e) => setInfo(e.target.value)}
            />
          </Field>
          <LanguageSelect value={settings.lang.titles} onChange={(c) => setLang("titles", c)} />
          <Field label="Number of titles">
            <input
              type="number"
              min={1}
              max={30}
              className={inputCls}
              value={count}
              onChange={(e) => setCount(e.target.value)}
            />
          </Field>
          <ModelSelect {...{ value: m.model, onChange: m.setModel, customValue: m.custom, onCustomChange: m.setCustom }} />
          <ErrorBanner message={error} />
          <SubmitButton loading={loading} disabled={!info.trim() || !m.resolved}>
            Generate titles
          </SubmitButton>
        </form>
      </Card>

      <div>
        {titles.length === 0 ? (
          <EmptyOutput>Your hook titles will appear here. Describe the video and generate.</EmptyOutput>
        ) : (
          <Card
            title={`${titles.length} titles`}
            action={<CopyButton text={titles.join("\n")} label="Copy all" />}
          >
            <ul className="divide-y divide-[#E3E9E5]">
              {titles.map((t, i) => (
                <li key={i} className="flex items-start justify-between gap-3 py-3">
                  <p className="text-[16px] leading-relaxed text-[#14211E]">{t}</p>
                  <CopyButton text={t} small />
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </div>
  );
}
