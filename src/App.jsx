import { useState, useEffect, useRef } from "react";
import {
  Heading,
  Film,
  Search,
  KeyRound,
  Copy,
  Check,
  Loader2,
  Sparkles,
  AlertCircle,
  Eye,
  EyeOff,
  Send,
  Settings as SettingsIcon,
  RotateCcw,
} from "lucide-react";

/* -------------------------------------------------------------------------- */
/*  Config                                                                    */
/* -------------------------------------------------------------------------- */

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

const MODELS = [
  { id: "nvidia/nemotron-3-ultra-550b-a55b:free", label: "NVIDIA · Nemotron-3 Ultra (550B)" },
  { id: "nvidia/nemotron-3.5-lightning:free", label: "NVIDIA · Nemotron-3.5 Lightning" },
  { id: "thinkingmachines/inkling:free", label: "Thinking Machines · Inkling" },
  { id: "google/gemini-2.0-flash-001", label: "Google · Gemini 2.0 Flash" },
];
const CUSTOM_MODEL = "__custom__";

const VIDEO_STYLES = [
  {
    id: "expert",
    label: "Expert explains all (any role you choose)",
    prompt:
      "A {{EXPERT}} speaks the ENTIRE video alone to camera, as the trusted expert in their field. Speak with the authority and vocabulary natural to that role, but do not invent specific credentials, names, clinics or statistics. Use {{EXPERT}} as the speaker name in the {{ROLE_COL}} column.",
  },
  {
    id: "problem-solution",
    label: "Real problem + solution (KOL speaks all)",
    prompt:
      "A KOL (influencer) speaks the ENTIRE video alone. Open with a relatable real-life problem told as a personal story, then present the solution. Use KOL as the speaker name in the {{ROLE_COL}} column.",
  },
  {
    id: "facts-solution",
    label: "Facts + solution (KOL speaks all)",
    prompt:
      "A KOL speaks the ENTIRE video alone. Open with surprising, credible facts or data about the topic, then present the solution. Use KOL as the speaker name in the {{ROLE_COL}} column.",
  },
  {
    id: "expert-kol",
    label: "Expert with KOL (2-person intro, then Expert speaks)",
    prompt:
      "Start with a short, natural 2-person chat intro between a KOL and a {{EXPERT}} (the KOL asks the question the audience is thinking; the expert reacts). After the intro, the {{EXPERT}} speaks for the rest of the video. Speak with the authority natural to that role without inventing credentials or statistics. Use KOL or {{EXPERT}} as the speaker name in the {{ROLE_COL}} column.",
  },
  {
    id: "kol-editor",
    label: "KOL with Video Editor (2-person intro, then KOL speaks)",
    prompt:
      "Start with a short, casual 2-person chat intro between a KOL and their Video Editor (the editor plays the curious, slightly skeptical friend behind the camera). After the intro, the KOL speaks for the rest of the video. Use KOL or {{EDITOR}} as the speaker name in the {{ROLE_COL}} column.",
  },
];

const VIDEO_FORMULAS = [
  {
    id: "results-first",
    label: "Results First → What You Did → Learn → Step",
    prompt:
      "Formula: Results First → What You Did → Learn → Step. Show massive proof/results upfront to build instant trust, explain what was done, then teach the exact steps.",
  },
  {
    id: "abc-stay",
    label: "A → B → C → Stay",
    prompt:
      "Formula: A → B → C → Stay. Start a list of tips/points and save the most valuable item for last, with a line that makes viewers stay until the end.",
  },
  {
    id: "belief-contradict",
    label: "Common Belief → Contradict → Stay → Why",
    prompt:
      "Formula: Common Belief → Contradict → Stay → Why. Shock the audience by saying a popular opinion is totally wrong, then keep them watching for the explanation.",
  },
  {
    id: "better-best",
    label: "Better Way → Best Way → Rehook → Watching",
    prompt:
      "Formula: Better Way → Best Way → Rehook → Watching. Escalate value: give a good tip, tease a better one, and rehook the viewer halfway through so they keep watching.",
  },
  {
    id: "dont-work",
    label: "Don't Work → Unless → Stay → How",
    prompt:
      "Formula: Don't Work → Unless → Stay → How. Agitate a painful problem (what people try doesn't work), introduce the secret missing piece with 'unless…', then show how to fix it.",
  },
];

/* -------------------------------------------------------------------------- */
/*  Languages, default prompts & saved settings                               */
/* -------------------------------------------------------------------------- */

// Output languages for Titles and Scripts. The script table headers, speaker
// names and cue examples are localised so the model stays consistent.
const LANGUAGES = {
  zh: {
    label: "中文 (Chinese)",
    name: "Chinese",
    audience: "Malaysian Chinese",
    voice:
      "Malaysian Chinese viewers (natural Malaysian Chinese nuances are encouraged; avoid stiff mainland-textbook phrasing)",
    cols: ["角色", "台词/动作", "画面/字幕/音效提示"],
    editor: "剪辑师",
    cues: "近镜头拍产品、字幕：…、轻快音乐、转场音效",
    section: "### 钩子 Hook (0-3秒)",
  },
  ms: {
    label: "Bahasa Melayu (Malay)",
    name: "Malay (Bahasa Malaysia)",
    audience: "Malaysian Malay-speaking",
    voice:
      "Malaysian Malay-speaking viewers (casual, natural Bahasa Malaysia as spoken in Malaysia, not Indonesian; light everyday slang is fine; avoid stiff textbook phrasing)",
    cols: ["Watak", "Dialog/Aksi", "Visual/Sari kata/Bunyi"],
    editor: "Editor Video",
    cues: "syot dekat produk, sari kata: …, muzik ceria, bunyi peralihan",
    section: "### Hook (0-3 saat)",
  },
  en: {
    label: "English",
    name: "English",
    audience: "Malaysian English-speaking",
    voice:
      "Malaysian viewers (conversational Malaysian English; light Manglish only where it feels natural; avoid stiff corporate phrasing)",
    cols: ["Role", "Dialogue/Action", "Visuals/Subtitles/Sound cues"],
    editor: "Video Editor",
    cues: "close-up of product, subtitle: …, upbeat music, transition sound effect",
    section: "### Hook (0-3 sec)",
  },
};

function langVars(L, expert = "Expert") {
  return {
    LANGUAGE: L.name,
    AUDIENCE: L.audience,
    VOICE: L.voice,
    ROLE_COL: L.cols[0],
    LINE_COL: L.cols[1],
    CUE_COL: L.cols[2],
    TABLE_HEADER: `| ${L.cols.join(" | ")} |\n| :--- | :--- | :--- |`,
    CUE_EXAMPLES: L.cues,
    SECTION_EXAMPLE: L.section,
    EXPERT: expert,
    DOCTOR: expert, // legacy alias for prompts saved before roles became customisable
    EDITOR: L.editor,
  };
}

// Preset speaker roles. Names are localised so the script table stays consistent.
// Add or remove rows freely; "Other" always lets the user type any role.
const EXPERT_ROLES = [
  { id: "doctor", zh: "医生/药剂师", ms: "Doktor/Ahli Farmasi", en: "Doctor/Pharmacist" },
  { id: "dermatologist", zh: "皮肤科医生", ms: "Pakar Dermatologi", en: "Dermatologist" },
  { id: "nutritionist", zh: "营养师", ms: "Pakar Pemakanan", en: "Nutritionist/Dietitian" },
  { id: "tcm", zh: "中医师", ms: "Pengamal Perubatan Cina (Sinseh)", en: "TCM Practitioner" },
  { id: "beauty", zh: "美容顾问", ms: "Perunding Kecantikan", en: "Beauty Consultant" },
  { id: "fitness", zh: "健身教练", ms: "Jurulatih Kecergasan", en: "Fitness Coach" },
  { id: "formulator", zh: "产品研发/配方师", ms: "Pembangun Formulasi Produk", en: "Product Formulator" },
  { id: "founder", zh: "品牌创办人", ms: "Pengasas Jenama", en: "Brand Founder" },
];
const CUSTOM_ROLE = "__custom_role__";

function resolveExpert(roleId, customRole, langCode) {
  if (roleId === CUSTOM_ROLE) return customRole.trim() || "Expert";
  const r = EXPERT_ROLES.find((x) => x.id === roleId) || EXPERT_ROLES[0];
  return r[langCode] || r.en;
}

// {{TOKEN}} placeholders are swapped in at generation time.
function fillTemplate(str, vars) {
  return str.replace(/\{\{(\w+)\}\}/g, (match, key) => (key in vars ? String(vars[key]) : match));
}

// A blank custom prompt falls back to the default.
const resolvePrompt = (override, fallback) => (override && override.trim() ? override : fallback);

const DEFAULT_PROMPTS = {
  titles: `You are an expert {{AUDIENCE}} social media copywriter who writes high-CTR hook titles for TikTok, Facebook Reels and XiaoHongShu.
Every title must be written strictly in {{LANGUAGE}}, in a catchy, curiosity-driven tone that feels natural to {{VOICE}}.
Use proven hook patterns: numbers, shock, questions, contrast, fear of missing out, 'nobody tells you', and personal stories.
Avoid exaggerated medical claims such as 'cure' or 'guaranteed'.
Output exactly {{COUNT}} titles, one per line, with no numbering, no quotation marks and no explanations.`,

  script: `You are an expert {{AUDIENCE}} social media scriptwriter. Write a highly engaging, natural-sounding short-form video script targeted at a Malaysian audience.
The entire output MUST be in {{LANGUAGE}}. The pacing must be fast for TikTok/Reels: hook in the first 3 seconds, short punchy lines, a clear call-to-action at the end, roughly 45–60 seconds when spoken.
Use a conversational, engaging tone that feels natural to {{VOICE}}.
Follow the exact Structural Formula and Video Style requested below.
Avoid exaggerated or illegal medical claims (no 'cure', 'guaranteed' or 'treats disease').

VIDEO STYLE: {{STYLE}}

STRUCTURAL FORMULA: {{FORMULA}}

OUTPUT FORMAT (strict): output the script as Markdown tables with exactly these three columns, in this order:
{{TABLE_HEADER}}
Rules: one row per spoken line or action beat (keep each row short). {{ROLE_COL}} = who speaks or acts. {{LINE_COL}} = the exact spoken line in {{LANGUAGE}}, or the action if nobody speaks. {{CUE_COL}} = camera shot, on-screen text, B-roll, music and sound-effect cues (e.g. {{CUE_EXAMPLES}}). Before each formula step, write a heading line like '{{SECTION_EXAMPLE}}' naming the formula step, then a table under it (repeat the header row in each table). Do not put anything else outside headings and tables: no intro, no closing remarks.`,

  seo: `You are a Facebook Video / Reels growth specialist for the Malaysian Chinese market.
Analyze the video script provided and produce algorithm-friendly publishing metadata for maximum reach, following current best practices: a scroll-stopping title, a description that hooks in the first line, natural keywords, a clear call-to-action, and a focused set of relevant hashtags (about 8–12).
ALL content must be in Chinese (hashtags may include English brand names where natural). Avoid exaggerated or illegal medical claims.

TITLE: one punchy headline wrapped in 【】, with 1–2 fitting emojis, built on the audience's pain point or curiosity.

DESCRIPTION: a SUMMARY of the video for Facebook readers, not a copy of the script. Follow this flow: (1) a relatable scene or opening line about the problem; (2) a short list of pain points, each line starting with ❌; (3) a myth-busting or insight line, then a 💡 line introducing the real solution; (4) the product name in 【】 with a 🍅/🧴/💊-style emoji that fits the product, followed by its key ingredients or benefits, each starting with ✨; (5) a closing line on the result the viewer gets; (6) a 🎁 offer line only if the script mentions an offer; (7) a final 👇 call-to-action line. Use short lines, line breaks between ideas, and emojis sparingly but visibly. Only use facts that appear in the script.

Here is an example of the desired style (for a different product; do NOT copy its content):
[TITLE]
{{EXAMPLE_TITLE}}

[DESCRIPTION]
{{EXAMPLE_DESCRIPTION}}

Reply in exactly this format and nothing else:

[TITLE]
(one title)

[DESCRIPTION]
(description)

[HASHTAGS]
(hashtags separated by spaces, each starting with #)`,
};

const DEFAULT_SETTINGS = {
  lang: { titles: "zh", script: "zh" },
  prompts: {}, // only prompts the user has edited are stored
  styles: {},
  formulas: {},
};

/* -------------------------------------------------------------------------- */
/*  OpenRouter helper + hook                                                  */
/* -------------------------------------------------------------------------- */

async function callOpenRouter({ apiKey, model, system, user, temperature = 0.9 }) {
  let res;
  try {
    res = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": window.location.origin,
        "X-Title": "KOL Video Scripts Generator",
      },
      body: JSON.stringify({
        model,
        temperature,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    });
  } catch {
    throw new Error("Could not reach OpenRouter. Check your internet connection and try again.");
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* non-JSON response */
  }

  if (!res.ok || data?.error) {
    if (res.status === 401 || res.status === 403) {
      throw new Error("OpenRouter rejected your API key. Open Settings and enter a valid key.");
    }
    if (res.status === 402) {
      throw new Error("Your OpenRouter account is out of credits. Add credits or pick a cheaper model.");
    }
    if (res.status === 429) {
      throw new Error("Rate limit reached. Wait a moment and try again.");
    }
    const msg = data?.error?.message || `Request failed with status ${res.status}.`;
    throw new Error(`Model error: ${msg}`);
  }

  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error("The model returned an empty response. Try again or choose another model.");
  return text.trim();
}

function useGenerate() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const run = async (fn) => {
    setLoading(true);
    setError("");
    try {
      return await fn();
    } catch (e) {
      setError(e.message || "Something went wrong.");
      return null;
    } finally {
      setLoading(false);
    }
  };
  return { loading, error, run, setError };
}

/* -------------------------------------------------------------------------- */
/*  Small UI building blocks                                                  */
/* -------------------------------------------------------------------------- */

const inputCls =
  "w-full rounded-lg border border-[#CBD5CF] bg-white px-3.5 py-2.5 text-[15px] text-[#14211E] placeholder:text-[#8A9A94] focus:border-[#1B7F68] focus:outline-none focus:ring-2 focus:ring-[#1B7F68]/25";

function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-[#14211E]">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-[#5E706A]">{hint}</span>}
    </label>
  );
}

function ModelSelect({ value, onChange, customValue, onCustomChange }) {
  return (
    <div className="space-y-2">
      <Field label="Model">
        <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
          {MODELS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
          <option value={CUSTOM_MODEL}>Custom model ID…</option>
        </select>
      </Field>
      {value === CUSTOM_MODEL && (
        <input
          className={inputCls}
          placeholder="e.g. mistralai/mistral-small"
          value={customValue}
          onChange={(e) => onCustomChange(e.target.value)}
        />
      )}
    </div>
  );
}

function LanguageSelect({ value, onChange }) {
  return (
    <Field label="Output language">
      <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
        {Object.entries(LANGUAGES).map(([code, l]) => (
          <option key={code} value={code}>
            {l.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

function useModel() {
  const [model, setModel] = useState(MODELS[0].id);
  const [custom, setCustom] = useState("");
  const resolved = model === CUSTOM_MODEL ? custom.trim() : model;
  return { model, setModel, custom, setCustom, resolved };
}

function CopyButton({ text, label = "Copy", small = false }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      type="button"
      onClick={copy}
      className={`inline-flex items-center gap-1.5 rounded-md border border-[#CBD5CF] bg-white font-medium text-[#14211E] transition-colors hover:bg-[#EEF3F0] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B7F68] ${
        small ? "px-2 py-1 text-xs" : "px-3 py-1.5 text-sm"
      }`}
    >
      {copied ? <Check size={small ? 13 : 15} className="text-[#1B7F68]" /> : <Copy size={small ? 13 : 15} />}
      {copied ? "Copied" : label}
    </button>
  );
}

function SubmitButton({ loading, disabled, children, loadingText = "Generating…" }) {
  return (
    <button
      type="submit"
      disabled={loading || disabled}
      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#145C4C] px-5 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-[#0F4A3D] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#145C4C] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55"
    >
      {loading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
      {loading ? loadingText : children}
    </button>
  );
}

function ErrorBanner({ message }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
    >
      <AlertCircle size={18} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

function Card({ title, subtitle, action, children, className = "" }) {
  return (
    <section className={`rounded-2xl border border-[#D5DDD8] bg-white p-5 sm:p-6 ${className}`}>
      {(title || action) && (
        <header className="mb-4 flex items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-lg font-semibold text-[#14211E]">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-sm text-[#5E706A]">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

function EmptyOutput({ children }) {
  return (
    <div className="flex min-h-[220px] items-center justify-center rounded-2xl border border-dashed border-[#B9C6BF] bg-[#EEF3F0]/60 p-8 text-center text-sm text-[#5E706A]">
      <p className="max-w-xs">{children}</p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Feature 1: Title generator                                                */
/* -------------------------------------------------------------------------- */

function TitleGenerator({ apiKey, settings, setLang }) {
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

/* -------------------------------------------------------------------------- */
/*  Script table rendering                                                    */
/* -------------------------------------------------------------------------- */

const splitRow = (line) =>
  line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());

const isSeparatorRow = (line) => /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line.trim());

// Turn the model's markdown into blocks: headings, paragraphs and tables.
function parseScript(text) {
  const lines = text.replace(/\r/g, "").split("\n");
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) {
      i++;
    } else if (trimmed.startsWith("|")) {
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        if (!isSeparatorRow(lines[i])) rows.push(splitRow(lines[i]));
        i++;
      }
      if (rows.length) blocks.push({ type: "table", header: rows[0], rows: rows.slice(1) });
    } else if (/^#{1,6}\s/.test(trimmed)) {
      blocks.push({ type: "heading", text: trimmed.replace(/^#{1,6}\s*/, "") });
      i++;
    } else {
      blocks.push({ type: "text", text: trimmed });
      i++;
    }
  }
  return blocks;
}

// Plain tab-separated version: pastes cleanly into Google Sheets, Excel, Docs and Notion.
function scriptToTsv(blocks) {
  const clean = (c) => c.replace(/<br\s*\/?>/gi, " ").replace(/\*\*/g, "").replace(/\t/g, " ");
  return blocks
    .map((b) => {
      if (b.type === "table")
        return [b.header, ...b.rows].map((r) => r.map(clean).join("\t")).join("\n");
      return clean(b.text);
    })
    .join("\n\n");
}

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
/*  Feature 2: Script generator                                               */
/* -------------------------------------------------------------------------- */

function ScriptGenerator({ apiKey, settings, setLang, onSendToSeo }) {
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

/* -------------------------------------------------------------------------- */
/*  Feature 3: SEO / Facebook optimizer                                       */
/* -------------------------------------------------------------------------- */

const SEO_EXAMPLE_TITLE = `【脸涂到像仙女，手脚黑到像斑马？🤦‍♀️ 很多大马女生都中招了！】`;

const SEO_EXAMPLE_DESCRIPTION = `在马来西亚每天大太阳☀️，我们出门前：
精华、防晒、粉底全往脸上涂，脸是顾得很白很美……
结果照镜子一看：
❌ 脖子跟脸两个颜色！
❌ 手臂晒出明显的“手表印”！
❌ 穿短裤短裙，双腿暗沉蜡黄，完全不敢穿无袖！
很多姐妹以为“擦美白Body Lotion”就够了？
在大马这种热带暴晒天气，只靠外涂根本赶不上紫外线制造黑色素的速度！
💡 想要真正【全身发光】，关键在于——由内而外！
🍅 【Lipo Crystal 水晶白番茄口服营养】
每天撕开一包直接喝，直接从身体底层开启“全身美白滤镜”：
✨ Herbosomal 水晶白番茄：深层阻断紫外线伤害，从根源分解黑色素沉淀！
✨ Liposomal 脂质体维C：超强抗氧化吸收率，加速淡斑、去黄、促进胶原蛋白生成！
✨ 全身均色透亮：不只是脸，连平时忽略的脖子、肩膀、手脚都一起亮起来！
不用再天天烦恼色差，让你素颜出门、穿吊带背心都能自信发光！✨
🎁 【限时宠粉优惠进行中】
想在这个夏天彻底摆脱“色差人”？
👇 立刻点击下方【Send Message】领取买赠福利与专属折扣！`;

function parseSeo(text) {
  const grab = (tag) => {
    const re = new RegExp(`\\[${tag}\\]([\\s\\S]*?)(?=\\[(?:TITLE|DESCRIPTION|HASHTAGS)\\]|$)`);
    const match = text.match(re);
    return match ? match[1].trim() : "";
  };
  return { title: grab("TITLE"), description: grab("DESCRIPTION"), hashtags: grab("HASHTAGS") };
}

function SeoGenerator({ apiKey, settings, script, setScript }) {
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

/* -------------------------------------------------------------------------- */
/*  Settings page                                                             */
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

function SettingsPage({ apiKey, onSaveKey, settings, setSettings }) {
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

/* -------------------------------------------------------------------------- */
/*  App shell                                                                 */
/* -------------------------------------------------------------------------- */

const TABS = [
  { id: "titles", label: "Titles", icon: Heading, blurb: "Hook titles that stop the scroll" },
  { id: "script", label: "Scripts", icon: Film, blurb: "Short-form scripts with cues" },
  { id: "seo", label: "SEO & Metadata", icon: Search, blurb: "Facebook title, description, hashtags" },
  { id: "settings", label: "Settings", icon: SettingsIcon, blurb: "API key and prompt customization" },
];

export default function App() {
  const [apiKey, setApiKey] = useState("");
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [tab, setTab] = useState("titles");
  const [seoScript, setSeoScript] = useState("");

  const needsKey = !apiKey;

  const saveKey = (k) => setApiKey(k);

  const setLang = (feature, code) =>
    setSettings((s) => ({ ...s, lang: { ...s.lang, [feature]: code } }));

  const goTo = (id) => {
    setTab(id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const sendToSeo = (text) => {
    setSeoScript(text);
    goTo("seo");
  };

  const active = TABS.find((t) => t.id === tab);

  return (
    <div
      className="min-h-screen bg-[#F2F5F3] text-[#14211E]"
      style={{ fontFamily: "'Noto Sans SC', 'Noto Sans', system-ui, -apple-system, 'Segoe UI', sans-serif" }}
    >
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;600;700&family=Noto+Sans:wght@400;500;600;700&display=swap');`}</style>

      <div className="mx-auto flex min-h-screen flex-col lg:flex-row">
        {/* Sidebar / top bar */}
        <aside className="bg-[#10302A] text-[#E7F0EC] lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0">
          <div className="flex items-center justify-between gap-3 px-5 py-4 lg:block lg:py-7">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">KOL Scripts Generator</h1>
              <p className="mt-0.5 hidden text-sm text-[#9DB8AF] lg:block">
                Short-video content for the Malaysian market
              </p>
            </div>
            <button
              type="button"
              onClick={() => goTo("settings")}
              className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B134] lg:mt-6 lg:w-full ${
                needsKey
                  ? "bg-[#F2B134] text-[#2B1F00] hover:bg-[#F6C45F]"
                  : "bg-white/10 text-white hover:bg-white/15"
              }`}
            >
              <KeyRound size={16} />
              {needsKey ? "Add API key" : "API key saved"}
            </button>
          </div>

          <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:px-3 lg:pb-0" aria-label="Sections">
            {TABS.map((t) => {
              const Icon = t.icon;
              const isActive = t.id === tab;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex shrink-0 items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-[15px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B134] ${
                    isActive ? "bg-white text-[#10302A]" : "text-[#C7D9D2] hover:bg-white/10"
                  }`}
                >
                  <Icon size={18} />
                  {t.label}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 lg:py-10">
          <div className="mb-6">
            <h2 className="text-2xl font-bold tracking-tight">{active.label}</h2>
            <p className="mt-1 text-[15px] text-[#4F625C]">{active.blurb}</p>
          </div>

          {tab === "settings" && (
            <SettingsPage apiKey={apiKey} onSaveKey={saveKey} settings={settings} setSettings={setSettings} />
          )}

          {tab !== "settings" && needsKey && (
            <Card className="max-w-xl">
              <div className="flex items-start gap-4">
                <div className="rounded-lg bg-[#E3F0EB] p-2.5 text-[#145C4C]">
                  <KeyRound size={22} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Add your OpenRouter key to start</h3>
                  <p className="mt-1 text-sm text-[#5E706A]">
                    Every generator calls OpenRouter directly from your browser, so nothing works until a key is
                    saved.
                  </p>
                  <button
                    type="button"
                    onClick={() => goTo("settings")}
                    className="mt-4 rounded-lg bg-[#145C4C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0F4A3D] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#145C4C] focus-visible:ring-offset-2"
                  >
                    Open Settings
                  </button>
                </div>
              </div>
            </Card>
          )}

          {!needsKey && (
            <>
              {/* Generator tabs stay mounted so outputs survive tab switches */}
              <div className={tab === "titles" ? "" : "hidden"}>
                <TitleGenerator apiKey={apiKey} settings={settings} setLang={setLang} />
              </div>
              <div className={tab === "script" ? "" : "hidden"}>
                <ScriptGenerator apiKey={apiKey} settings={settings} setLang={setLang} onSendToSeo={sendToSeo} />
              </div>
              <div className={tab === "seo" ? "" : "hidden"}>
                <SeoGenerator apiKey={apiKey} settings={settings} script={seoScript} setScript={setSeoScript} />
              </div>
            </>
          )}

          <footer className="mt-12 border-t border-[#D5DDD8] pt-5 text-center text-sm text-[#5E706A]">
            Developed by <span className="font-semibold text-[#145C4C]">Wai Lam</span>
            <span aria-hidden="true" className="mx-2">·</span>
            <a
              href="https://github.com/leftcross-dev"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#145C4C] underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B7F68]"
            >
              GitHub
            </a>
          </footer>
        </main>
      </div>
    </div>
  );
}