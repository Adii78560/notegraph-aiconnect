import { toolError } from '@tensorpass/aiconnect';
import type { ToolDefinition, ToolSource } from '@tensorpass/aiconnect';
import { addNote, getNotes } from './notesStore.ts';

export const LIST_NOTES = 'list_notes';
export const SEARCH_NOTES = 'search_notes';
export const READ_NOTE = 'read_note';
export const CREATE_NOTE = 'create_note';

export const NOTES_TOOLS: ToolDefinition[] = [
  {
    name: LIST_NOTES,
    description: 'List all notes in the workspace with their id, title, tags, and updatedAt date.',
    annotations: { readOnlyHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        tag: { type: 'string', description: 'Optional tag to filter notes by.' },
      },
    },
  },
  {
    name: SEARCH_NOTES,
    description: 'Search notes by keyword across titles, tags, and content.',
    annotations: { readOnlyHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Keyword or phrase to search for.' },
      },
      required: ['query'],
    },
  },
  {
    name: READ_NOTE,
    description: 'Read the full markdown content of a specific note by its id or title.',
    annotations: { readOnlyHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        idOrTitle: { type: 'string', description: 'The note id or exact/partial title.' },
      },
      required: ['idOrTitle'],
    },
  },
  {
    name: CREATE_NOTE,
    title: 'Create a note',
    description: 'Create and save a new note in the workspace. Call only when the user asks to save or create a note.',
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Short descriptive title of the note.' },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional lowercase tags for categorizing the note.',
        },
        content: { type: 'string', description: 'The body content of the note.' },
      },
      required: ['title', 'content'],
    },
  },
];

export const notesTools: ToolSource = {
  listTools: async () => NOTES_TOOLS,
  async callTool(name, args) {
    const record = (args ?? {}) as Record<string, unknown>;
    const all = getNotes();

    if (name === LIST_NOTES) {
      const tag = typeof record.tag === 'string' ? record.tag.trim().toLowerCase() : '';
      const filtered = tag ? all.filter((n) => n.tags.includes(tag)) : all;
      return JSON.stringify(filtered.map(({ id, title, tags, updatedAt }) => ({ id, title, tags, updatedAt })));
    }

    if (name === SEARCH_NOTES) {
      const query = typeof record.query === 'string' ? record.query.trim().toLowerCase() : '';
      if (!query) {
        return toolError('Provide a non-empty search query.');
      }
      const matches = all.filter(
        (n) =>
          n.title.toLowerCase().includes(query)
          || n.content.toLowerCase().includes(query)
          || n.tags.some((t) => t.includes(query)),
      );
      return JSON.stringify(matches);
    }

    if (name === READ_NOTE) {
      const needle = typeof record.idOrTitle === 'string' ? record.idOrTitle.trim().toLowerCase() : '';
      if (!needle) {
        return toolError('Provide a note id or title.');
      }
      const found = all.find((n) => n.id.toLowerCase() === needle)
        ?? all.find((n) => n.title.toLowerCase().includes(needle));
      if (!found) {
        return toolError(`No note matched "${record.idOrTitle}".`);
      }
      return JSON.stringify(found);
    }

    if (name === CREATE_NOTE) {
      const title = typeof record.title === 'string' ? record.title.trim() : '';
      const content = typeof record.content === 'string' ? record.content.trim() : '';
      const tags = Array.isArray(record.tags) ? record.tags.filter((t): t is string => typeof t === 'string') : [];
      if (!title || !content) {
        return toolError('Both title and content are required to create a note.');
      }
      const created = addNote({ title, tags, content });
      return JSON.stringify(created);
    }

    throw new Error(`Unknown tool: ${name}`);
  },
};
