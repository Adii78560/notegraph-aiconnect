# NoteGraph AI

A local-first Markdown knowledge workspace powered by **TensorPass AI Connect** (`@tensorpass/aiconnect` + `@tensorpass/aiconnect-react`).

Visitors connect **their own AI account** (ChatGPT, Claude, Gemini, OpenRouter via AI Wallet, or TensorPass free answers) to search, summarize, and create notes—with **zero backend inference cost**.

## Features

- **AI Search (`<AiSearch />`)**: Instant AI-powered search bar across your notes.
- **Docked AI Assistant (`<AiChatPanel />`)**: Side-panel chat with `ToolSource` tool calling (`list_notes`, `search_notes`, `read_note`, `create_note`).
- **Human-in-the-loop Tool Approval**: Read-only tools (`readOnlyHint: true`) run automatically, while `create_note` (`readOnlyHint: false`, `approval="ask"`) prompts the visitor for approval before modifying notes.
- **OAuth Callback Support**: Includes `callback.html` + `finishSignIn()` from `@tensorpass/aiconnect/callback` for web sign-in.

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## Build for Production

```bash
npm run build
```

Deploy the generated `dist/` folder to Vercel, Netlify, or GitHub Pages.
