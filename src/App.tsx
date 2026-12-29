import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AiChatPanel,
  AiSearch,
  ConnectButton,
  useAiConnect,
} from '@tensorpass/aiconnect-react';
import type { AiModuleHandle } from '@tensorpass/aiconnect-react';
import {
  addNote,
  deleteNote,
  getNotes,
  resetNotes,
  subscribeNotes,
  updateNote,
} from './notesStore.ts';
import type { Note } from './notesStore.ts';
import { notesTools } from './notesTools.ts';

const SYSTEM_PROMPT = [
  'You are NoteGraph AI, an assistant for this local Markdown knowledge workspace.',
  'Always inspect the user\'s notes using list_notes, search_notes, or read_note before answering questions about their notes.',
  'Only call create_note when the user explicitly asks to create or save a new note.',
  'Keep answers concise, accurate, and grounded in the notes.',
].join(' ');

const SUGGESTIONS = [
  'Summarize my notes on TypeScript and React',
  'What do my notes say about rate limiting?',
  'Create a study note comparing REST vs GraphQL',
];

export function App() {
  const { state, client } = useAiConnect();
  const [notes, setNotes] = useState<Note[]>(() => getNotes());
  const [selectedId, setSelectedId] = useState<string>(() => getNotes()[0]?.id ?? '');
  const [activeTag, setActiveTag] = useState<string>('all');
  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftTags, setDraftTags] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const chatRef = useRef<AiModuleHandle>(null);

  useEffect(() => {
    return subscribeNotes(() => {
      const latest = getNotes();
      setNotes(latest);
      setSelectedId((prev) => (latest.some((n) => n.id === prev) ? prev : latest[0]?.id ?? ''));
    });
  }, []);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const note of notes) {
      for (const tag of note.tags) {
        set.add(tag);
      }
    }
    return ['all', ...[...set].sort()];
  }, [notes]);

  const visibleNotes = useMemo(() => {
    if (activeTag === 'all') {
      return notes;
    }
    return notes.filter((n) => n.tags.includes(activeTag));
  }, [notes, activeTag]);

  const selectedNote = notes.find((n) => n.id === selectedId) ?? visibleNotes[0] ?? null;

  function startEdit(note: Note) {
    setDraftTitle(note.title);
    setDraftTags(note.tags.join(', '));
    setDraftContent(note.content);
    setEditing(true);
  }

  function handleSaveEdit() {
    if (!selectedNote || !draftTitle.trim()) {
      return;
    }
    updateNote(selectedNote.id, {
      title: draftTitle.trim(),
      tags: draftTags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean),
      content: draftContent,
    });
    setEditing(false);
  }

  function handleCreateBlank() {
    const created = addNote({
      title: 'Untitled Note',
      tags: ['draft'],
      content: 'Write your notes here, or ask the AI assistant to draft them for you.',
    });
    setActiveTag('all');
    setSelectedId(created.id);
    startEdit(created);
  }

  function askAssistant(prompt: string) {
    chatRef.current?.ask(prompt);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-dot" aria-hidden="true" />
          <div>
            <h1>NoteGraph AI</h1>
            <p className="subtitle">Visitor-owned AI knowledge workspace · powered by TensorPass AI Connect</p>
          </div>
        </div>

        <div className="topbar-search">
          <AiSearch
            system={SYSTEM_PROMPT}
            tools={notesTools}
            placeholder="Ask AI across your notes..."
            suggestions={['Summarize all my notes', 'Explain AI Connect BYOK']}
          />
        </div>

        <div className="topbar-actions">
          <button type="button" className="btn btn-secondary" onClick={handleCreateBlank}>
            + New Note
          </button>
          {state.status === 'connected' ? (
            <div className="connected-pill">
              <span>{state.providerName}{state.model ? ` · ${state.model}` : ''}</span>
              <button type="button" className="link-btn" onClick={() => client.disconnect()}>
                {state.account ? 'Sign out' : 'Disconnect'}
              </button>
            </div>
          ) : (
            <ConnectButton />
          )}
        </div>
      </header>

      <div className="workspace">
        <aside className="sidebar">
          <div className="sidebar-header">
            <h2>Notes ({visibleNotes.length})</h2>
            <button type="button" className="link-btn" onClick={resetNotes} title="Restore sample notes">
              Reset
            </button>
          </div>

          <div className="tag-row" role="tablist" aria-label="Filter notes by tag">
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                className={`tag-chip ${activeTag === tag ? 'active' : ''}`}
                onClick={() => setActiveTag(tag)}
              >
                {tag === 'all' ? 'All' : `#${tag}`}
              </button>
            ))}
          </div>

          <ul className="note-list">
            {visibleNotes.map((note) => (
              <li key={note.id}>
                <button
                  type="button"
                  className={`note-item ${selectedNote?.id === note.id ? 'selected' : ''}`}
                  onClick={() => {
                    setSelectedId(note.id);
                    setEditing(false);
                  }}
                >
                  <span className="note-item-title">{note.title}</span>
                  <span className="note-item-meta">
                    {note.tags.map((t) => `#${t}`).join(' ')} · {note.updatedAt}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <main className="editor-pane">
          {selectedNote ? (
            editing ? (
              <div className="editor-form">
                <input
                  className="input-title"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder="Note title"
                />
                <input
                  className="input-tags"
                  value={draftTags}
                  onChange={(e) => setDraftTags(e.target.value)}
                  placeholder="Comma-separated tags (e.g. react, typescript)"
                />
                <textarea
                  className="input-content"
                  value={draftContent}
                  onChange={(e) => setDraftContent(e.target.value)}
                  rows={14}
                />
                <div className="editor-actions">
                  <button type="button" className="btn btn-primary" onClick={handleSaveEdit}>
                    Save changes
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => setEditing(false)}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <article className="note-view">
                <div className="note-view-header">
                  <div>
                    <h2>{selectedNote.title}</h2>
                    <div className="note-tags">
                      {selectedNote.tags.map((tag) => (
                        <span key={tag} className="tag-badge">#{tag}</span>
                      ))}
                      <span className="updated-date">Updated {selectedNote.updatedAt}</span>
                    </div>
                  </div>
                  <div className="note-view-actions">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => askAssistant(`Summarize and give me 3 key takeaways from "${selectedNote.title}"`)}
                    >
                      Ask AI about this note
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={() => startEdit(selectedNote)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => deleteNote(selectedNote.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>

                <pre className="note-body">{selectedNote.content}</pre>

                <section className="quick-prompts">
                  <h3>Try with your own AI account</h3>
                  <div className="prompt-grid">
                    {SUGGESTIONS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        className="prompt-card"
                        onClick={() => askAssistant(prompt)}
                      >
                        {prompt} →
                      </button>
                    ))}
                  </div>
                </section>
              </article>
            )
          ) : (
            <div className="empty-state">
              <p>No notes yet. Click <strong>+ New Note</strong> or ask the AI assistant to create one.</p>
            </div>
          )}
        </main>
      </div>

      <AiChatPanel
        ref={chatRef}
        title="NoteGraph Assistant"
        launcherLabel="Ask AI"
        intro="Ask anything about your notes, or ask me to create a new study note (write actions ask your approval first)."
        system={SYSTEM_PROMPT}
        tools={notesTools}
        approval="ask"
        suggestions={SUGGESTIONS}
      />
    </div>
  );
}
