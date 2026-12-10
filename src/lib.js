import { useState } from "react";
import { OPENROUTER_URL, MODELS, CUSTOM_MODEL } from "./config";

/* -------------------------------------------------------------------------- */
/*  Prompt templates                                                          */
/* -------------------------------------------------------------------------- */

// {{TOKEN}} placeholders are swapped in at generation time.
export function fillTemplate(str, vars) {
  return str.replace(/\{\{(\w+)\}\}/g, (match, key) => (key in vars ? String(vars[key]) : match));
}

// A blank custom prompt falls back to the default.
export const resolvePrompt = (override, fallback) => (override && override.trim() ? override : fallback);

/* -------------------------------------------------------------------------- */
/*  OpenRouter helper + hooks                                                 */
/* -------------------------------------------------------------------------- */

export async function callOpenRouter({ apiKey, model, system, user, temperature = 0.9 }) {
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

export function useGenerate() {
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

export function useModel() {
  const [model, setModel] = useState(MODELS[0].id);
  const [custom, setCustom] = useState("");
  const resolved = model === CUSTOM_MODEL ? custom.trim() : model;
  return { model, setModel, custom, setCustom, resolved };
}

/* -------------------------------------------------------------------------- */
/*  Script parsing                                                            */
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
export function parseScript(text) {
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
export function scriptToTsv(blocks) {
  const clean = (c) => c.replace(/<br\s*\/?>/gi, " ").replace(/\*\*/g, "").replace(/\t/g, " ");
  return blocks
    .map((b) => {
      if (b.type === "table")
        return [b.header, ...b.rows].map((r) => r.map(clean).join("\t")).join("\n");
      return clean(b.text);
    })
    .join("\n\n");
}

/* -------------------------------------------------------------------------- */
/*  SEO parsing                                                               */
/* -------------------------------------------------------------------------- */

export function parseSeo(text) {
  const grab = (tag) => {
    const re = new RegExp(`\\[${tag}\\]([\\s\\S]*?)(?=\\[(?:TITLE|DESCRIPTION|HASHTAGS)\\]|$)`);
    const match = text.match(re);
    return match ? match[1].trim() : "";
  };
  return { title: grab("TITLE"), description: grab("DESCRIPTION"), hashtags: grab("HASHTAGS") };
}
