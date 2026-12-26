import { env } from "cloudflare:workers";

// Notes are kept in Workers KV (the NOTES binding), never in the Worker's memory.
// A Worker runs as many short-lived copies around the world: a note kept in a
// variable would vanish when that copy restarts, and other copies would never see it.
// KV is shared by every copy, so a note created through one call is there for the next.

export type Note = {
	id: string;
	title: string;
	body: string;
	tags: string[];
	createdAt: string;
};

// Small summary stored as KV metadata, so list_notes can show every note
// from one list() call instead of reading each note separately.
type NoteMetadata = {
	title: string;
	tags: string[];
	createdAt: string;
};

const PREFIX = "note:";

function keyFor(id: string): string {
	return `${PREFIX}${id}`;
}

export async function createNote(title: string, body: string, tags: string[]): Promise<Note> {
	const note: Note = {
		id: crypto.randomUUID(),
		title,
		body,
		tags,
		createdAt: new Date().toISOString(),
	};
	const metadata: NoteMetadata = { title: note.title, tags: note.tags, createdAt: note.createdAt };
	await env.NOTES.put(keyFor(note.id), JSON.stringify(note), { metadata });
	return note;
}

export async function getNote(id: string): Promise<Note | null> {
	const note = await env.NOTES.get<Note>(keyFor(id), "json");
	return note ? { ...note, tags: note.tags ?? [] } : null;
}

// Returns true if the note existed and was deleted, false if there was no such note.
export async function deleteNote(id: string): Promise<boolean> {
	const existing = await env.NOTES.get(keyFor(id));
	if (existing === null) return false;
	await env.NOTES.delete(keyFor(id));
	return true;
}

export type NoteSummary = { id: string; title: string; tags: string[]; createdAt: string };

// The tag filter is applied to each page, so a filtered page can hold fewer than
// `limit` notes; nextCursor still says whether more pages exist.
export async function listNotes(
	limit: number,
	cursor?: string,
	tag?: string,
): Promise<{ notes: NoteSummary[]; nextCursor?: string }> {
	const page = await env.NOTES.list<NoteMetadata>({ prefix: PREFIX, limit, cursor });
	const all = page.keys.map((key) => ({
		id: key.name.slice(PREFIX.length),
		title: key.metadata?.title ?? "(untitled)",
		tags: key.metadata?.tags ?? [],
		createdAt: key.metadata?.createdAt ?? "",
	}));
	const notes = tag ? all.filter((n) => n.tags.includes(tag)) : all;
	return page.list_complete ? { notes } : { notes, nextCursor: page.cursor };
}
