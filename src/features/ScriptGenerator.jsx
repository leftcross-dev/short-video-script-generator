import { useState } from "react";
import { Send } from "lucide-react";
import {
  VIDEO_STYLES,
  VIDEO_FORMULAS,
  EXPERT_ROLES,
  CUSTOM_ROLE,
  LANGUAGES,
  DEFAULT_PROMPTS,
  langVars,
  resolveExpert,
} from "../config";
import {
  callOpenRouter,
  fillTemplate,
  resolvePrompt,
  parseScript,
  scriptToTsv,
  useGenerate,
  useModel,
} from "../lib";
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

/* -------------------------------------------------------------------------- */
/*  Script table rendering                                                    */
/* -------------------------------------------------------------------------- */

function CellText({ text }) {
  const lines = text.split(/<br\s*\/?>/i);
  return lines.map((line, li) => (
    <span key={li} className="block">
      {line.split(/(\*\*[^*]+\*\*)/g).map((part, pi) =>
        part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
          <strong key={pi}>{part.slice(2, -2)}</strong>
        ) : (
          <span key={pi}>{part}</span>
        )
      )}
    </span>
  ));
}

function ScriptTable({ text }) {
  const blocks = parseScript(text);
  return (
    <div className="space-y-5">
      {blocks.map((b, bi) => {
        if (b.type === "heading")
          return (
            <h3 key={bi} className="pt-1 text-base font-semibold text-[#145C4C]">
              {b.text.replace(/\*\*/g, "")}
            </h3>
          );
        if (b.type === "text")
          return (
            <p key={bi} className="text-[15px] leading-relaxed text-[#4F625C]">
              <CellText text={b.text} />
            </p>
          );
        return (
          <div key={bi} className="overflow-x-auto rounded-xl border border-[#D5DDD8]">
            <table className="w-full min-w-[640px] border-collapse text-left text-[15px]">
              <thead>
                <tr className="bg-[#10302A] text-white">
                  {b.header.map((h, hi) => (
                    <th
                      key={hi}
                      className={`px-4 py-2.5 text-sm font-semibold ${
                        hi === 0 ? "w-28" : hi === 1 ? "w-[46%]" : ""
                      }`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {b.rows.map((row, ri) => (
                  <tr key={ri} className="border-t border-[#E3E9E5] align-top">
                    {b.header.map((_, ci) => (
                      <td
                        key={ci}
                        className={`px-4 py-3 leading-relaxed ${
                          ci === 0
                            ? "font-semibold text-[#145C4C]"
                            : ci === 1
                            ? "text-[#14211E]"
                            : "bg-[#FBF6E8] text-[#6B5A22]"
                        }`}
                      >
                        <CellText text={row[ci] ?? ""} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Script generator                                                          */
/* -------------------------------------------------------------------------- */

export default function ScriptGenerator({ apiKey, settings, setLang, onSendToSeo }) {
  const [topic, setTopic] = useState("");
  const [product, setProduct] = useState("");
  const [musts, setMusts] = useState("");
  const [styleId, setStyleId] = useState(VIDEO_STYLES[0].id);
  const [formulaId, setFormulaId] = useState(VIDEO_FORMULAS[0].id);
  const [roleId, setRoleId] = useState(EXPERT_ROLES[0].id);
  const [customRole, setCustomRole] = useState("");
  const m = useModel();
  const { loading, error, run } = useGenerate();
  const [script, setScript] = useState("");

  // Show the role picker only when the chosen style (or its edited text) uses the expert.
  const activeStyle = VIDEO_STYLES.find((s) => s.id === styleId);
  const needsExpert = /\{\{(EXPERT|DOCTOR)\}\}/.test(resolvePrompt(settings.styles[styleId], activeStyle.prompt));
  const roleMissing = needsExpert && roleId === CUSTOM_ROLE && !customRole.trim();

  const submit = async (e) => {
    e.preventDefault();
    const style = VIDEO_STYLES.find((s) => s.id === styleId);
    const formula = VIDEO_FORMULAS.find((f) => f.id === formulaId);

    const L = LANGUAGES[settings.lang.script] || LANGUAGES.zh;
    const expert = resolveExpert(roleId, customRole, settings.lang.script);
    const vars = langVars(L, expert);
    const styleText = fillTemplate(resolvePrompt(settings.styles[styleId], style.prompt), vars);
    const formulaText = fillTemplate(resolvePrompt(settings.formulas[formulaId], formula.prompt), vars);
    const system = fillTemplate(resolvePrompt(settings.prompts.script, DEFAULT_PROMPTS.script), {
      ...vars,
      STYLE: styleText,
      FORMULA: formulaText,
    });

    const user =
      `Output language: ${L.name}\n` +
      (needsExpert ? `Expert speaker role: ${expert}\n` : "") +
      `Video topic / title: ${topic}\n` +
      `Product name: ${product}\n` +
      `Compulsory ingredients / elements to mention:\n${musts || "(none specified)"}`;

    const result = await run(() =>
      callOpenRouter({ apiKey, model: m.resolved, system, user, temperature: 0.85 })
    );
    if (result) setScript(result);
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,460px)_minmax(0,1fr)]">
      <Card title="Script brief" subtitle="Pick a speaker setup and a structure, then describe the product.">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Video topic / title">
            <input
              required
              className={inputCls}
              placeholder="e.g. 为什么你睡够8小时还是累？"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            />
          </Field>
          <Field label="Product name">
            <input
              required
              className={inputCls}
              value={product}
              onChange={(e) => setProduct(e.target.value)}
            />
          </Field>
          <Field label="Compulsory ingredients / elements to mention">
            <textarea
              rows={4}
              className={inputCls}
              placeholder="Key ingredients, certifications, offers, usage instructions…"
              value={musts}
              onChange={(e) => setMusts(e.target.value)}
            />
          </Field>
          <LanguageSelect value={settings.lang.script} onChange={(c) => setLang("script", c)} />
          <Field label="Video style">
            <select className={inputCls} value={styleId} onChange={(e) => setStyleId(e.target.value)}>
              {VIDEO_STYLES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
          {needsExpert && (
            <div className="space-y-2">
              <Field label="Expert / speaker role" hint="Who is the authority in this video? Pick a preset or type any role.">
                <select className={inputCls} value={roleId} onChange={(e) => setRoleId(e.target.value)}>
                  {EXPERT_ROLES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r[settings.lang.script] || r.en}
                    </option>
                  ))}
                  <option value={CUSTOM_ROLE}>Other (type your own)…</option>
                </select>
              </Field>
              {roleId === CUSTOM_ROLE && (
                <input
                  className={inputCls}
                  placeholder="e.g. Sleep coach, Hairstylist, Chef, 睡眠顾问"
                  value={customRole}
                  onChange={(e) => setCustomRole(e.target.value)}
                />
              )}
            </div>
          )}
          <Field label="Video formula">
            <select className={inputCls} value={formulaId} onChange={(e) => setFormulaId(e.target.value)}>
              {VIDEO_FORMULAS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </Field>
          <ModelSelect {...{ value: m.model, onChange: m.setModel, customValue: m.custom, onCustomChange: m.setCustom }} />
          <ErrorBanner message={error} />
          <SubmitButton loading={loading} disabled={!topic.trim() || !product.trim() || !m.resolved || roleMissing}>
            Generate script
          </SubmitButton>
        </form>
      </Card>

      <div>
        {!script ? (
          <EmptyOutput>Your script, with visual and audio cues, will appear here.</EmptyOutput>
        ) : (
          <Card
            title="Video script"
            action={
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => onSendToSeo(script)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#145C4C] px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-[#0F4A3D] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#145C4C] focus-visible:ring-offset-2"
                >
                  <Send size={15} />
                  Optimize for Facebook
                </button>
                <CopyButton text={scriptToTsv(parseScript(script))} label="Copy as table" />
                <CopyButton text={script} label="Copy text" />
              </div>
            }
          >
            <ScriptTable text={script} />
          </Card>
        )}
      </div>
    </div>
  );
}
