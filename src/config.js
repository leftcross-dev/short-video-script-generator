/* -------------------------------------------------------------------------- */
/*  Models                                                                    */
/* -------------------------------------------------------------------------- */

export const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

export const MODELS = [
  { id: "nvidia/nemotron-3-ultra-550b-a55b:free", label: "NVIDIA · Nemotron-3 Ultra (550B)" },
  { id: "nvidia/nemotron-3.5-lightning:free", label: "NVIDIA · Nemotron-3.5 Lightning" },
  { id: "thinkingmachines/inkling:free", label: "Thinking Machines · Inkling" },
  { id: "google/gemini-2.0-flash-001", label: "Google · Gemini 2.0 Flash" },
];
export const CUSTOM_MODEL = "__custom__";

/* -------------------------------------------------------------------------- */
/*  Video styles & formulas                                                   */
/* -------------------------------------------------------------------------- */

export const VIDEO_STYLES = [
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

export const VIDEO_FORMULAS = [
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
/*  Languages & expert roles                                                  */
/* -------------------------------------------------------------------------- */

// Output languages for Titles and Scripts. The script table headers, speaker
// names and cue examples are localised so the model stays consistent.
export const LANGUAGES = {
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

export function langVars(L, expert = "Expert") {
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
export const EXPERT_ROLES = [
  { id: "doctor", zh: "医生/药剂师", ms: "Doktor/Ahli Farmasi", en: "Doctor/Pharmacist" },
  { id: "dermatologist", zh: "皮肤科医生", ms: "Pakar Dermatologi", en: "Dermatologist" },
  { id: "nutritionist", zh: "营养师", ms: "Pakar Pemakanan", en: "Nutritionist/Dietitian" },
  { id: "tcm", zh: "中医师", ms: "Pengamal Perubatan Cina (Sinseh)", en: "TCM Practitioner" },
  { id: "beauty", zh: "美容顾问", ms: "Perunding Kecantikan", en: "Beauty Consultant" },
  { id: "fitness", zh: "健身教练", ms: "Jurulatih Kecergasan", en: "Fitness Coach" },
  { id: "formulator", zh: "产品研发/配方师", ms: "Pembangun Formulasi Produk", en: "Product Formulator" },
  { id: "founder", zh: "品牌创办人", ms: "Pengasas Jenama", en: "Brand Founder" },
];
export const CUSTOM_ROLE = "__custom_role__";

export function resolveExpert(roleId, customRole, langCode) {
  if (roleId === CUSTOM_ROLE) return customRole.trim() || "Expert";
  const r = EXPERT_ROLES.find((x) => x.id === roleId) || EXPERT_ROLES[0];
  return r[langCode] || r.en;
}

/* -------------------------------------------------------------------------- */
/*  Default prompts & saved settings                                          */
/* -------------------------------------------------------------------------- */

export const DEFAULT_PROMPTS = {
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

export const DEFAULT_SETTINGS = {
  lang: { titles: "zh", script: "zh" },
  prompts: {}, // only prompts the user has edited are stored
  styles: {},
  formulas: {},
};

/* -------------------------------------------------------------------------- */
/*  SEO example (filled into the SEO prompt)                                  */
/* -------------------------------------------------------------------------- */

export const SEO_EXAMPLE_TITLE = `【脸涂到像仙女，手脚黑到像斑马？🤦‍♀️ 很多大马女生都中招了！】`;

export const SEO_EXAMPLE_DESCRIPTION = `在马来西亚每天大太阳☀️，我们出门前：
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
