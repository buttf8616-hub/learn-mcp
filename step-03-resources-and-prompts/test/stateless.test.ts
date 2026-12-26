import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

// Every MCP request names its protocol version, capabilities and client in _meta
// (the 2026-07-28 spec has no initialize handshake and no sessions).
const meta = {
	"io.modelcontextprotocol/protocolVersion": "2026-07-28",
	"io.modelcontextprotocol/clientCapabilities": {},
	"io.modelcontextprotocol/clientInfo": { name: "vitest", version: "1.0.0" },
};

function mcpRequest(id: number, method: string, params: Record<string, unknown>, name?: string): Request {
	const headers: Record<string, string> = {
		// Real clients always send Host; the handler rejects a request without one
		// (protection against DNS rebinding), so the test sends it too.
		host: "localhost",
		"content-type": "application/json",
		accept: "application/json, text/event-stream",
		"mcp-protocol-version": "2026-07-28",
		"mcp-method": method,
	};
	if (name) headers["mcp-name"] = name;
	return new Request("http://localhost/mcp", {
		method: "POST",
		headers,
		body: JSON.stringify({ jsonrpc: "2.0", id, method, params: { ...params, _meta: meta } }),
	});
}

type ToolResult = {
	id: number;
	result: { content: { type: string; text: string }[]; structuredContent?: Record<string, unknown>; isError?: boolean };
};

async function send(request: Request): Promise<ToolResult> {
	const response = await exports.default.fetch(request);
	expect(response.status).toBe(200);
	return (await response.json()) as ToolResult;
}

describe("learn-mcp-step-03", () => {
	it("lists the four notes tools", async () => {
		const body = (await (await exports.default.fetch(mcpRequest(1, "tools/list", {}))).json()) as {
			result: { tools: { name: string; annotations?: Record<string, boolean> }[] };
		};
		const tools = body.result.tools;
		expect(tools.map((tool) => tool.name).sort()).toEqual(["create_note", "delete_note", "get_note", "list_notes"]);
		expect(tools.find((t) => t.name === "delete_note")?.annotations?.destructiveHint).toBe(true);
		expect(tools.find((t) => t.name === "list_notes")?.annotations?.readOnlyHint).toBe(true);
	});

	it("creates, reads, lists and deletes a note, kept in KV", async () => {
		const created = await send(
			mcpRequest(1, "tools/call", { name: "create_note", arguments: { title: "Call Ali", body: "About the March order." } }, "create_note"),
		);
		const note = created.result.structuredContent?.note as { id: string; title: string };
		expect(note.title).toBe("Call Ali");

		const read = await send(mcpRequest(2, "tools/call", { name: "get_note", arguments: { id: note.id } }, "get_note"));
		expect(read.result.content[0]!.text).toContain("About the March order.");

		const listed = await send(mcpRequest(3, "tools/call", { name: "list_notes", arguments: {} }, "list_notes"));
		const ids = (listed.result.structuredContent?.notes as { id: string }[]).map((n) => n.id);
		expect(ids).toContain(note.id);

		const deleted = await send(mcpRequest(4, "tools/call", { name: "delete_note", arguments: { id: note.id } }, "delete_note"));
		expect(deleted.result.structuredContent).toEqual({ deletedId: note.id });
	});

	it("keeps no state: 20 concurrent create_note calls each get their own note back", async () => {
		const titles = Array.from({ length: 20 }, (_, i) => `Note ${i + 1}`);
		const replies = await Promise.all(
			titles.map((title, i) =>
				send(mcpRequest(i + 1, "tools/call", { name: "create_note", arguments: { title, body: `Body of ${title}` } }, "create_note")),
			),
		);
		replies.forEach((reply, i) => {
			expect(reply.id).toBe(i + 1);
			const note = reply.result.structuredContent?.note as { title: string; body: string };
			expect(note.title).toBe(titles[i]);
			expect(note.body).toBe(`Body of ${titles[i]}`);
		});
	});

	it("returns a recoverable error for a note that does not exist", async () => {
		const missing = "00000000-0000-4000-8000-000000000000";
		const reply = await send(mcpRequest(1, "tools/call", { name: "get_note", arguments: { id: missing } }, "get_note"));
		expect(reply.result.isError).toBe(true);
		expect(reply.result.content[0]!.text).toContain("Call list_notes");
	});

	it("rejects invalid input instead of saving it", async () => {
		const reply = await send(
			mcpRequest(1, "tools/call", { name: "create_note", arguments: { title: "", body: "x" } }, "create_note"),
		);
		expect(reply.result.isError).toBe(true);
	});

	it("lists notes as note:// resources and reads one", async () => {
		const created = await send(
			mcpRequest(1, "tools/call", { name: "create_note", arguments: { title: "Warehouse hours", body: "Lahore closes at 6 pm.", tags: ["ops"] } }, "create_note"),
		);
		const id = (created.result.structuredContent?.note as { id: string }).id;

		const list = (await (await exports.default.fetch(mcpRequest(2, "resources/list", {}))).json()) as {
			result: { resources: { uri: string; name: string }[] };
		};
		expect(list.result.resources.map((r) => r.uri)).toContain(`note://${id}`);

		const uri = `note://${id}`;
		const read = (await (await exports.default.fetch(mcpRequest(3, "resources/read", { uri }, uri))).json()) as {
			result: { contents: { text: string }[] };
		};
		expect(read.result.contents[0]!.text).toContain("Lahore closes at 6 pm.");
	});

	it("filters list_notes by tag", async () => {
		await send(mcpRequest(1, "tools/call", { name: "create_note", arguments: { title: "Client call", body: "Ask about the invoice.", tags: ["client"] } }, "create_note"));
		await send(mcpRequest(2, "tools/call", { name: "create_note", arguments: { title: "Shopping", body: "Buy tape.", tags: ["home"] } }, "create_note"));
		const listed = await send(mcpRequest(3, "tools/call", { name: "list_notes", arguments: { tag: "client" } }, "list_notes"));
		const notes = listed.result.structuredContent?.notes as { title: string; tags: string[] }[];
		expect(notes.length).toBeGreaterThan(0);
		expect(notes.every((n) => n.tags.includes("client"))).toBe(true);
	});

	it("offers the summarize_notes prompt, which points the model at the notes tools", async () => {
		const list = (await (await exports.default.fetch(mcpRequest(1, "prompts/list", {}))).json()) as {
			result: { prompts: { name: string }[] };
		};
		expect(list.result.prompts.map((p) => p.name)).toEqual(["summarize_notes"]);

		const got = (await (
			await exports.default.fetch(mcpRequest(2, "prompts/get", { name: "summarize_notes", arguments: { tag: "client" } }, "summarize_notes"))
		).json()) as { result: { messages: { content: { text: string } }[] } };
		const text = got.result.messages[0]!.content.text;
		expect(text).toContain("list_notes");
		expect(text).toContain('"client"');
	});

	it("answers 404 outside /mcp", async () => {
		const response = await exports.default.fetch("http://localhost/");
		expect(response.status).toBe(404);
	});
});
