import { useState } from "react";
import { Heading, Film, Search, KeyRound, Settings as SettingsIcon } from "lucide-react";
import { DEFAULT_SETTINGS } from "./config";
import { Card } from "./ui";
import TitleGenerator from "./features/TitleGenerator";
import ScriptGenerator from "./features/ScriptGenerator";
import SeoGenerator from "./features/SeoGenerator";
import SettingsPage from "./features/SettingsPage";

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
