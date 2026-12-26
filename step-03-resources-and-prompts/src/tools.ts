import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { createNote, deleteNote, getNote, listNotes } from "./notes-store.ts";
import { notifyNotesChanged } from "./notify.ts";

// One Zod schema per input and output: it gives the TypeScript type,
// the runtime check and the JSON Schema the model reads.
// Names, descriptions and schemas are prompts for the model, so each one says
// what the tool does, when to use it, and what it does not do.

const NoteId = z.uuid().describe("The note's ID, exactly as list_notes or create_note returned it.");

const NoteSchema = z.object({
	id: z.string().describe("The note's ID."),
	title: z.string().describe("The note's title."),
	body: z.string().describe("The full text of the note."),
	tags: z.array(z.string()).describe("The note's tags."),
	createdAt: z.string().describe("When the note was created, as an ISO 8601 timestamp in UTC."),
});

const NoteSummarySchema = z.object({
	id: z.string().describe("The note's ID, for get_note or delete_note."),
	title: z.string().describe("The note's title."),
	tags: z.array(z.string()).describe("The note's tags."),
	createdAt: z.string().describe("When the note was created, as an ISO 8601 timestamp in UTC."),
});

// Tags are short lowercase words, so "Client" and "client" are the same tag.
const Tag = z
	.string()
	.trim()
	.toLowerCase()
	.min(1)
	.max(30)
	.regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and dashes only.")
	.describe('A short tag such as "client" or "follow-up".');

const ListNotesInput = z.object({
	limit: z.number().int().min(1).max(50).default(20).describe("How many notes to return, from 1 to 50. Defaults to 20."),
	cursor: z
		.string()
		.max(1000)
		.optional()
		.describe("The nextCursor from a previous list_notes call, to get the next page. Leave it out for the first page."),
	tag: Tag.optional().describe('Only list notes with this tag, for example "client". Leave it out to list every note.'),
});

const ListNotesOutput = z.object({
	notes: z.array(NoteSummarySchema).describe("The notes on this page: ID, title and creation time, without the text."),
	nextCursor: z.string().optional().describe("Present when there are more notes. Pass it as cursor to get the next page."),
});

const GetNoteInput = z.object({ id: NoteId });
const GetNoteOutput = z.object({ note: NoteSchema });

const CreateNoteInput = z.object({
	title: z
		.string()
		.trim()
		.min(1)
		.max(100)
		.describe('A short title for the note, up to 100 characters, for example "Call Ali about the March order".'),
	body: z.string().trim().min(1).max(5000).describe("The text of the note, up to 5,000 characters."),
	tags: z.array(Tag).max(5).default([]).describe("Up to 5 tags for the note. Leave it out for no tags."),
});
const CreateNoteOutput = z.object({ note: NoteSchema });

const DeleteNoteInput = z.object({ id: NoteId });
const DeleteNoteOutput = z.object({ deletedId: z.string().describe("The ID of the note that was deleted.") });

// A clear, recoverable error: the model reads the text and can fix its next call.
function toolError(message: string) {
	return { isError: true, content: [{ type: "text" as const, text: message }] };
}

export function registerTools(server: McpServer): void {
	server.registerTool(
		"list_notes",
		{
			title: "List notes",
			description:
				"Lists the saved notes with each note's ID, title, tags and creation time, but not its text. It can filter by one tag. Use it when the user wants to see, browse or find their notes, or when you need a note's ID. To read one note in full, use get_note.",
			inputSchema: ListNotesInput,
			outputSchema: ListNotesOutput,
			annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
		},
		async ({ limit, cursor, tag }) => {
			const result = await listNotes(limit, cursor, tag);
			const text =
				result.notes.length === 0
					? "There are no notes yet."
					: `Found ${result.notes.length} note(s):\n` +
						result.notes.map((n) => `- ${n.title} (id: ${n.id})`).join("\n") +
						(result.nextCursor ? "\nMore notes exist: call list_notes again with the nextCursor." : "");
			return { content: [{ type: "text", text }], structuredContent: result };
		},
	);

	server.registerTool(
		"get_note",
		{
			title: "Read a note",
			description:
				"Reads one note in full (title and text) by its ID. Use it when the user asks what a particular note says. If you don't know the ID, call list_notes first.",
			inputSchema: GetNoteInput,
			outputSchema: GetNoteOutput,
			annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
		},
		async ({ id }) => {
			const note = await getNote(id);
			if (!note) {
				return toolError(`No note has the ID ${id}. Call list_notes to see the notes that exist and their IDs.`);
			}
			return { content: [{ type: "text", text: `${note.title}\n\n${note.body}` }], structuredContent: { note } };
		},
	);

	server.registerTool(
		"create_note",
		{
			title: "Create a note",
			description:
				"Saves a new note with a title, text and optional tags, and returns it with its new ID. Use it when the user asks you to write down, save, remember or note something. It never changes an existing note.",
			inputSchema: CreateNoteInput,
			outputSchema: CreateNoteOutput,
			annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
		},
		async ({ title, body, tags }) => {
			const note = await createNote(title, body, tags);
			notifyNotesChanged();
			return {
				content: [{ type: "text", text: `Saved the note "${note.title}" (id: ${note.id}).` }],
				structuredContent: { note },
			};
		},
	);

	server.registerTool(
		"delete_note",
		{
			title: "Delete a note",
			description:
				"Permanently deletes one note by its ID. It cannot be undone. Use it only when the user clearly asks to delete or remove a note. If you don't know the ID, call list_notes first.",
			inputSchema: DeleteNoteInput,
			outputSchema: DeleteNoteOutput,
			annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
		},
		async ({ id }) => {
			const deleted = await deleteNote(id);
			if (!deleted) {
				return toolError(`No note has the ID ${id}, so nothing was deleted. Call list_notes to see the notes that exist.`);
			}
			notifyNotesChanged();
			return { content: [{ type: "text", text: `Deleted the note with id ${id}.` }], structuredContent: { deletedId: id } };
		},
	);
}
