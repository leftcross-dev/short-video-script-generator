import { useState, useEffect } from "react";
import { Check, AlertCircle, Eye, EyeOff, RotateCcw } from "lucide-react";
import { DEFAULT_PROMPTS, VIDEO_STYLES, VIDEO_FORMULAS } from "../config";
import { Card, inputCls } from "../ui";

/* -------------------------------------------------------------------------- */
/*  Prompt editors                                                            */
/* -------------------------------------------------------------------------- */

function TokenList({ tokens }) {
  if (!tokens.length) return null;
  return (
    <p className="mt-2 text-xs text-[#5E706A]">
      Placeholders filled in automatically:{" "}
      {tokens.map((t) => (
        <code key={t} className="mr-1 rounded bg-[#EEF3F0] px-1.5 py-0.5 text-[11px] text-[#145C4C]">
          {`{{${t}}}`}
        </code>
      ))}
    </p>
  );
}

function PromptEditor({
  title,
  subtitle,
  value,
  defaultValue,
  onChange,
  onReset,
  rows = 10,
  tokens = [],
  required = [],
  extra = null,
}) {
  const current = value ?? defaultValue;
  const modified = current !== defaultValue;
  const missing = required.filter((r) => !current.includes(r));

  return (
    <Card
      title={title}
      subtitle={subtitle}
      action={
        <div className="flex items-center gap-2">
          {modified && (
            <span className="rounded-full bg-[#FBF6E8] px-2.5 py-0.5 text-xs font-medium text-[#6B5A22]">
              Edited
            </span>
          )}
          <button
            type="button"
            onClick={onReset}
            disabled={!modified}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5CF] bg-white px-3 py-1.5 text-sm font-medium text-[#14211E] transition-colors hover:bg-[#EEF3F0] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B7F68] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <RotateCcw size={14} />
            Reset to default
          </button>
        </div>
      }
    >
      <div className="space-y-3">
        {extra}
        <textarea
          aria-label={title}
          rows={rows}
          spellCheck={false}
          className={`${inputCls} font-mono text-[13px] leading-relaxed`}
          value={current}
          onChange={(e) => onChange(e.target.value)}
        />
        {missing.length > 0 && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900"
          >
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <span>
              Missing {missing.map((m) => m).join(", ")}. Without it the output may not work as expected.
            </span>
          </div>
        )}
        {current.trim() === "" && (
          <p className="text-xs text-[#5E706A]">An empty prompt falls back to the default when generating.</p>
        )}
      </div>
      <TokenList tokens={tokens} />
    </Card>
  );
}

// One editor for a list of items (video styles / formulas), picked from a dropdown.
function ItemPromptEditor({ title, subtitle, items, overrides, onChange, onReset, tokens }) {
  const [id, setId] = useState(items[0].id);
  const item = items.find((i) => i.id === id);
  const isEdited = (i) => overrides[i.id] !== undefined && overrides[i.id] !== i.prompt;

  return (
    <PromptEditor
      title={title}
      subtitle={subtitle}
      value={overrides[id]}
      defaultValue={item.prompt}
      onChange={(text) => onChange(id, text, item.prompt)}
      onReset={() => onReset(id)}
      rows={6}
      tokens={tokens}
      extra={
        <select
          aria-label={title}
          className={inputCls}
          value={id}
          onChange={(e) => setId(e.target.value)}
        >
          {items.map((i) => (
            <option key={i.id} value={i.id}>
              {i.label}
              {isEdited(i) ? "  (edited)" : ""}
            </option>
          ))}
        </select>
      }
    />
  );
}

/* -------------------------------------------------------------------------- */
/*  Settings page                                                             */
/* -------------------------------------------------------------------------- */

export default function SettingsPage({ apiKey, onSaveKey, settings, setSettings }) {
  const [draft, setDraft] = useState(apiKey);
  const [show, setShow] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setDraft(apiKey);
  }, [apiKey]);

  const saveKey = (e) => {
    e.preventDefault();
    onSaveKey(draft.trim());
    setSaved(true);
  };

  const setOverride = (group, key, text, def) =>
    setSettings((s) => {
      const next = { ...s[group] };
      if (text === def) delete next[key];
      else next[key] = text;
      return { ...s, [group]: next };
    });

  const resetOverride = (group, key) =>
    setSettings((s) => {
      const next = { ...s[group] };
      delete next[key];
      return { ...s, [group]: next };
    });

  const anyEdited =
    Object.keys(settings.prompts).length +
      Object.keys(settings.styles).length +
      Object.keys(settings.formulas).length >
    0;

  const resetAll = () => {
    if (window.confirm("Reset every custom prompt back to its default?")) {
      setSettings((s) => ({ ...s, prompts: {}, styles: {}, formulas: {} }));
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      {/* API key */}
      <Card
        title="OpenRouter API key"
        subtitle="Kept in memory for this session only (never saved) and sent directly to OpenRouter. You will need to re-enter it after a refresh. Get one at openrouter.ai/keys."
      >
        <form onSubmit={saveKey}>
          <div className="relative">
            <input
              type={show ? "text" : "password"}
              aria-label="OpenRouter API key"
              className={`${inputCls} pr-11`}
              placeholder="sk-or-v1-…"
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                setSaved(false);
              }}
              autoComplete="off"
              spellCheck={false}
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              aria-label={show ? "Hide key" : "Show key"}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[#5E706A] hover:bg-[#EEF3F0] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B7F68]"
            >
              {show ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          <div className="mt-4 flex items-center justify-between gap-3">
            {apiKey ? (
              <button
                type="button"
                onClick={() => {
                  onSaveKey("");
                  setSaved(false);
                }}
                className="text-sm font-medium text-red-700 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
              >
                Remove key
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-3">
              {saved && (
                <span className="inline-flex items-center gap-1 text-sm text-[#1B7F68]">
                  <Check size={15} /> Saved
                </span>
              )}
              <button
                type="submit"
                disabled={!draft.trim() || draft.trim() === apiKey}
                className="rounded-lg bg-[#145C4C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F4A3D] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#145C4C] focus-visible:ring-offset-2 disabled:opacity-50"
              >
                Save key
              </button>
            </div>
          </div>
        </form>
      </Card>

      {/* Prompts */}
      <div className="flex flex-wrap items-end justify-between gap-3 pt-2">
        <div>
          <h3 className="text-lg font-bold tracking-tight">Prompt customization</h3>
          <p className="mt-0.5 text-sm text-[#5E706A]">
            Edits apply to the next generation and last until you refresh or close the page. Output language for Titles and
            Scripts is chosen on each generator&rsquo;s form.
          </p>
        </div>
        <button
          type="button"
          onClick={resetAll}
          disabled={!anyEdited}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5CF] bg-white px-3 py-1.5 text-sm font-medium text-[#14211E] transition-colors hover:bg-[#EEF3F0] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B7F68] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <RotateCcw size={14} />
          Reset all prompts
        </button>
      </div>

      <PromptEditor
        title="Titles prompt"
        subtitle="System prompt used by the Titles generator."
        value={settings.prompts.titles}
        defaultValue={DEFAULT_PROMPTS.titles}
        onChange={(t) => setOverride("prompts", "titles", t, DEFAULT_PROMPTS.titles)}
        onReset={() => resetOverride("prompts", "titles")}
        rows={9}
        tokens={["COUNT", "LANGUAGE", "AUDIENCE", "VOICE"]}
        required={["{{COUNT}}", "{{LANGUAGE}}"]}
      />

      <PromptEditor
        title="Scripts prompt"
        subtitle="System prompt used by the Scripts generator. Keep the table format so the script renders as a table."
        value={settings.prompts.script}
        defaultValue={DEFAULT_PROMPTS.script}
        onChange={(t) => setOverride("prompts", "script", t, DEFAULT_PROMPTS.script)}
        onReset={() => resetOverride("prompts", "script")}
        rows={16}
        tokens={[
          "LANGUAGE",
          "AUDIENCE",
          "VOICE",
          "STYLE",
          "FORMULA",
          "TABLE_HEADER",
          "ROLE_COL",
          "LINE_COL",
          "CUE_COL",
          "CUE_EXAMPLES",
          "SECTION_EXAMPLE",
        ]}
        required={["{{LANGUAGE}}", "{{STYLE}}", "{{FORMULA}}", "{{TABLE_HEADER}}"]}
      />

      <ItemPromptEditor
        title="Video style prompts"
        subtitle="Pick a style and edit the instruction that is inserted into {{STYLE}}."
        items={VIDEO_STYLES}
        overrides={settings.styles}
        onChange={(id, text, def) => setOverride("styles", id, text, def)}
        onReset={(id) => resetOverride("styles", id)}
        tokens={["EXPERT", "EDITOR", "ROLE_COL"]}
      />

      <ItemPromptEditor
        title="Video formula prompts"
        subtitle="Pick a formula and edit the instruction that is inserted into {{FORMULA}}."
        items={VIDEO_FORMULAS}
        overrides={settings.formulas}
        onChange={(id, text, def) => setOverride("formulas", id, text, def)}
        onReset={(id) => resetOverride("formulas", id)}
        tokens={[]}
      />

      <PromptEditor
        title="SEO & Metadata prompt"
        subtitle="System prompt used by the SEO generator. Keep the [TITLE], [DESCRIPTION] and [HASHTAGS] output format."
        value={settings.prompts.seo}
        defaultValue={DEFAULT_PROMPTS.seo}
        onChange={(t) => setOverride("prompts", "seo", t, DEFAULT_PROMPTS.seo)}
        onReset={() => resetOverride("prompts", "seo")}
        rows={16}
        tokens={["EXAMPLE_TITLE", "EXAMPLE_DESCRIPTION"]}
        required={["[TITLE]", "[DESCRIPTION]", "[HASHTAGS]"]}
      />
    </div>
  );
}
