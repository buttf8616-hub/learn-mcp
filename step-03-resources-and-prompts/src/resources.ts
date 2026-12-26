import { type McpServer, ResourceTemplate } from "@modelcontextprotocol/server";
import { getNote, listNotes } from "./notes-store.ts";

// Each note is also a resource at note://{id}. Resources are chosen by the
// app or the user (for example "attach this note"), not by the model.
// list returns the notes, and read returns one note's text.

function noteText(note: { title: string; body: string; tags: string[] }): string {
	const tags = note.tags.length > 0 ? `\nTags: ${note.tags.join(", ")}` : "";
	return `# ${note.title}\n\n${note.body}${tags}`;
}

export function registerResources(server: McpServer): void {
	server.registerResource(
		"note",
		new ResourceTemplate("note://{id}", {
			list: async () => {
				// The first 50 notes, so the list stays small for the client.
				const { notes } = await listNotes(50);
				return {
					resources: notes.map((n) => ({
						uri: `note://${n.id}`,
						name: n.title,
						description: `Note created ${n.createdAt}`,
						mimeType: "text/markdown",
					})),
				};
			},
		}),
		{
			title: "Note",
			description: "One saved note: its title, text and tags, as Markdown.",
			mimeType: "text/markdown",
		},
		async (uri, variables) => {
			const id = String(variables.id ?? "");
			const note = await getNote(id);
			if (!note) {
				throw new Error(`No note has the ID ${id}. List the note resources to see the ones that exist.`);
			}
			return { contents: [{ uri: uri.href, mimeType: "text/markdown", text: noteText(note) }] };
		},
	);
}
