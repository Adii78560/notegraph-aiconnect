export interface Note {
  id: string;
  title: string;
  tags: string[];
  content: string;
  updatedAt: string;
}

const STORAGE_KEY = 'notegraph-aiconnect-notes-v1';

const SEED_NOTES: Note[] = [
  {
    id: 'react-rsc',
    title: 'React Server Components vs Client Components',
    tags: ['react', 'architecture'],
    updatedAt: '2026-12-28',
    content: [
      'Server Components run only on the server and ship zero component JS to the browser.',
      '',
      'Use Client Components (`"use client"`) when you need:',
      '- React hooks (`useState`, `useEffect`, `useRef`)',
      '- Browser APIs (`localStorage`, `window`, `IntersectionObserver`)',
      '- Event handlers (`onClick`, `onChange`)',
      '',
      'Rule of thumb: keep interactive leaves as Client Components and push data fetching up to Server Components.',
    ].join('\n'),
  },
  {
    id: 'ts-narrowing',
    title: 'TypeScript Type Narrowing Patterns',
    tags: ['typescript', 'patterns'],
    updatedAt: '2026-12-27',
    content: [
      'Discriminated unions are the cleanest way to model state machines:',
      '',
      'type Result<T> =',
      '  | { ok: true; data: T }',
      '  | { ok: false; error: string };',
      '',
      'Always enable `strict: true` and use `never` exhaustiveness checks in `switch` statements so missing cases fail at compile time.',
    ].join('\n'),
  },
  {
    id: 'rate-limiting',
    title: 'System Design: Rate Limiting Algorithms',
    tags: ['system-design', 'backend'],
    updatedAt: '2026-12-26',
    content: [
      'Common rate limiting strategies:',
      '1. Token Bucket — allows controlled bursts while enforcing average rate.',
      '2. Leaky Bucket — smooths traffic into a fixed output rate.',
      '3. Sliding Window Log / Counter — accurate boundary behavior without the fixed-window spike.',
      '',
      'In distributed systems, Redis Lua scripts keep `INCR` + `EXPIRE` atomic.',
    ].join('\n'),
  },
  {
    id: 'aiconnect-byok',
    title: 'Why Visitor-Owned AI (AI Connect) Matters',
    tags: ['ai', 'aiconnect'],
    updatedAt: '2026-12-29',
    content: [
      'Traditional AI features force site owners to pay per-token inference bills and manage API keys on a backend.',
      '',
      'With TensorPass AI Connect:',
      '- Visitors bring their own AI account (ChatGPT, Claude, Gemini, OpenRouter) via AI Wallet or web sign-in.',
      '- Static sites can run rich AI chat, search, and MCP tool calls with zero backend inference cost.',
      '- Read-only tools run seamlessly; write tools show an approval card to the visitor first.',
    ].join('\n'),
  },
];

type Listener = () => void;
const listeners = new Set<Listener>();

function loadNotes(): Note[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return SEED_NOTES;
    }
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as Note[]) : SEED_NOTES;
  } catch {
    return SEED_NOTES;
  }
}

let notes: Note[] = loadNotes();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  } catch {
    // Ignore storage quota errors in restricted browsing modes.
  }
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeNotes(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getNotes(): Note[] {
  return notes;
}

export function addNote(input: { title: string; tags?: string[]; content: string }): Note {
  const slug = input.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || 'note';
  const note: Note = {
    id: `${slug}-${Date.now().toString(36)}`,
    title: input.title.trim(),
    tags: (input.tags ?? []).map((t) => t.trim().toLowerCase()).filter(Boolean),
    content: input.content.trim(),
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  notes = [note, ...notes];
  persist();
  return note;
}

export function updateNote(id: string, patch: Partial<Pick<Note, 'title' | 'tags' | 'content'>>): Note | null {
  const index = notes.findIndex((n) => n.id === id);
  if (index === -1) {
    return null;
  }
  const updated: Note = {
    ...notes[index],
    ...patch,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  notes = notes.map((n, i) => (i === index ? updated : n));
  persist();
  return updated;
}

export function deleteNote(id: string): boolean {
  const next = notes.filter((n) => n.id !== id);
  if (next.length === notes.length) {
    return false;
  }
  notes = next;
  persist();
  return true;
}

export function resetNotes(): void {
  notes = SEED_NOTES;
  persist();
}
