# KOL Scripts Generator

A browser-based tool for creating short-form video content for the Malaysian market (TikTok, Facebook Reels, XiaoHongShu). It generates hook titles, full video scripts with visual and audio cues, and Facebook-ready SEO metadata, all through [OpenRouter](https://openrouter.ai).

There is no backend. The app runs entirely in the browser and calls OpenRouter directly.

## Features

### Titles
Generate 1 to 30 scroll-stopping hook titles from a short brief (product, audience, pain points, selling points). Copy a single title or all of them at once.

### Scripts
Generate a 45 to 60 second script as a structured table with three columns: speaker, dialogue or action, and visual / subtitle / sound cues.

- **Video styles**
  - Expert explains all
  - Real problem + solution (KOL speaks all)
  - Facts + solution (KOL speaks all)
  - Expert with KOL (2-person intro, then the expert speaks)
  - KOL with Video Editor (2-person intro, then the KOL speaks)
- **Any expert role.** Styles that feature an expert are not limited to Doctor or Pharmacist. Choose a preset (Dermatologist, Nutritionist, TCM Practitioner, Beauty Consultant, Fitness Coach, Product Formulator, Brand Founder) or type any role you like.
- **Video formulas.** After some research, these are the standard video formulas used by many content creators:
  - Results First → What You Did → Learn → Step
  - A → B → C → Stay
  - Common Belief → Contradict → Stay → Why
  - Better Way → Best Way → Rehook → Watching
  - Don't Work → Unless → Stay → How
- **Export.** Copy as a tab-separated table (pastes cleanly into Google Sheets, Excel, Docs and Notion) or as plain text.

### SEO & Metadata
Turn a script into a Facebook title, description and hashtag set. Send a script straight from the Scripts tab with one click, or paste your own.

### Settings
Enter your OpenRouter API key and edit every system prompt (titles, scripts, SEO), plus each video style and formula instruction. Edited prompts are flagged, and each can be reset to its default.

### Languages and models
- Output languages for Titles and Scripts: Chinese (Malaysian Chinese), Bahasa Melayu, and English. Table headers, role names and cue examples are localised so output stays consistent.
- Choose from a built-in list of OpenRouter models, or enter any custom model ID.

## Tech stack

- [React](https://react.dev)
- [Tailwind CSS](https://tailwindcss.com) (v3 directives in `index.css`)
- [lucide-react](https://lucide.dev) for icons
- [OpenRouter](https://openrouter.ai) chat completions API

## Project structure

```
src/
├── main.jsx    # React entry point
├── App.jsx     # The whole app: UI, prompts, OpenRouter client
└── index.css   # Tailwind directives
```

## Getting started

### Prerequisites
- Node.js 18 or later
- An OpenRouter API key from [openrouter.ai/keys](https://openrouter.ai/keys)

### Run it

If you already have a Vite + React + Tailwind project, copy `App.jsx`, `main.jsx` and `index.css` into `src/` and run:

```bash
npm install lucide-react
npm run dev
```

To start from scratch:

```bash
npm create vite@latest kol-scripts-generator -- --template react
cd kol-scripts-generator
npm install
npm install lucide-react
npm install -D tailwindcss@3 postcss autoprefixer
npx tailwindcss init -p
```

Set the content paths in `tailwind.config.js`:

```js
content: ["./index.html", "./src/**/*.{js,jsx}"],
```

Replace `src/App.jsx`, `src/main.jsx` and `src/index.css` with the files from this repository, then:

```bash
npm run dev
```

Open the local URL Vite prints, go to **Settings**, and paste your OpenRouter key.

### Build for production

```bash
npm run build
npm run preview
```

## Usage

1. Open **Settings** and save your OpenRouter API key.
2. **Titles:** describe the video, pick a language and count, then generate.
3. **Scripts:** enter the topic and product, pick a style (and an expert role if the style uses one), pick a formula, then generate.
4. Click **Optimize for Facebook** on a script to send it to **SEO & Metadata**.
5. Copy results with the copy buttons.

## Privacy and security

- **Nothing is saved.** The app does not use localStorage or any other browser storage. Your API key, custom prompts and language choices live in memory only and reset when you refresh or close the page.
- **Your key goes straight to OpenRouter.** Requests are made from your browser, so the key is visible to anyone using your browser's developer tools. Use your own key, set a spending limit on it, and do not deploy this app with a shared key baked in.
- Generated content should be reviewed before publishing. The default prompts steer away from exaggerated medical claims, but you remain responsible for compliance with advertising and health-claim rules in your market.

## Customising

- **Expert role presets:** edit the `EXPERT_ROLES` array in `App.jsx`.
- **Models:** edit the `MODELS` array in `App.jsx`.
- **Video styles and formulas:** edit `VIDEO_STYLES` and `VIDEO_FORMULAS`, or change them at runtime in **Settings**.
- **Languages:** add an entry to the `LANGUAGES` object (name, audience, voice, table headers, cue examples, section heading).
- **Prompt placeholders:** prompts support `{{TOKEN}}` placeholders such as `{{LANGUAGE}}`, `{{EXPERT}}`, `{{STYLE}}` and `{{FORMULA}}`, which are filled in at generation time. The full list for each prompt is shown beneath its editor in Settings.

## License

This project is licensed under the [MIT License](LICENSE).