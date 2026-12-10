import { useState } from "react";
import { DEFAULT_PROMPTS, SEO_EXAMPLE_TITLE, SEO_EXAMPLE_DESCRIPTION } from "../config";
import { callOpenRouter, fillTemplate, resolvePrompt, parseSeo, useGenerate, useModel } from "../lib";
import { Card, Field, inputCls, ModelSelect, ErrorBanner, SubmitButton, EmptyOutput, CopyButton } from "../ui";

export default function SeoGenerator({ apiKey, settings, script, setScript }) {
  const m = useModel();
  const { loading, error, run } = useGenerate();
  const [raw, setRaw] = useState("");
  const parsed = raw ? parseSeo(raw) : null;
  const parsedOk = parsed && (parsed.title || parsed.description || parsed.hashtags);

  const submit = async (e) => {
    e.preventDefault();
    const result = await run(() =>
      callOpenRouter({
        apiKey,
        model: m.resolved,
        temperature: 0.7,
        system: fillTemplate(resolvePrompt(settings.prompts.seo, DEFAULT_PROMPTS.seo), {
          EXAMPLE_TITLE: SEO_EXAMPLE_TITLE,
          EXAMPLE_DESCRIPTION: SEO_EXAMPLE_DESCRIPTION,
        }),
        user: `Video script:\n\n${script}`,
      })
    );
    if (result) setRaw(result);
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,460px)_minmax(0,1fr)]">
      <Card title="Script to optimize" subtitle="Paste a script, or send one over from the Script tab.">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Video script">
            <textarea
              required
              rows={12}
              className={inputCls}
              placeholder="Paste your video script here…"
              value={script}
              onChange={(e) => setScript(e.target.value)}
            />
          </Field>
          <ModelSelect {...{ value: m.model, onChange: m.setModel, customValue: m.custom, onCustomChange: m.setCustom }} />
          <ErrorBanner message={error} />
          <SubmitButton loading={loading} disabled={!script.trim() || !m.resolved}>
            Generate SEO &amp; metadata
          </SubmitButton>
        </form>
      </Card>

      <div className="space-y-5">
        {!raw && <EmptyOutput>Your Facebook title, description and hashtags will appear here.</EmptyOutput>}

        {raw && parsedOk && (
          <>
            {parsed.title && (
              <Card title="Title" action={<CopyButton text={parsed.title} />}>
                <p className="whitespace-pre-wrap text-[17px] font-medium leading-relaxed text-[#14211E]">
                  {parsed.title}
                </p>
              </Card>
            )}
            {parsed.description && (
              <Card title="Description" action={<CopyButton text={parsed.description} />}>
                <p className="whitespace-pre-wrap text-[16px] leading-[1.85] text-[#14211E]">{parsed.description}</p>
              </Card>
            )}
            {parsed.hashtags && (
              <Card title="Hashtags" action={<CopyButton text={parsed.hashtags} />}>
                <div className="flex flex-wrap gap-2">
                  {parsed.hashtags
                    .split(/\s+/)
                    .filter(Boolean)
                    .map((tag, i) => (
                      <span key={i} className="rounded-full bg-[#E3F0EB] px-3 py-1 text-sm text-[#145C4C]">
                        {tag}
                      </span>
                    ))}
                </div>
              </Card>
            )}
            <div className="flex justify-end">
              <CopyButton
                label="Copy everything"
                text={[parsed.title, parsed.description, parsed.hashtags].filter(Boolean).join("\n\n")}
              />
            </div>
          </>
        )}

        {raw && !parsedOk && (
          <Card title="SEO output" action={<CopyButton text={raw} />}>
            <div className="whitespace-pre-wrap text-[16px] leading-[1.85] text-[#14211E]">{raw}</div>
          </Card>
        )}
      </div>
    </div>
  );
}
