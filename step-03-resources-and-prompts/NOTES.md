# Step 03 notes: Resources and prompts

**Live server:** https://learn-mcp-step-03.buttf8616.workers.dev/mcp

Route: FDE Hackathon
Hours: in class 0 · at home 1 · total 1

## What I built and how to run it

Step 02's notes server, with its own KV namespace (`learn-mcp-step-03-notes`), now uses all three MCP primitives:

| Primitive | Who controls it | In this server |
| --- | --- | --- |
| **Tools** | The **model** decides when to call one | `list_notes` (now with a `tag` filter), `get_note`, `create_note` (now with up to 5 tags), `delete_note` |
| **Resources** | The **app or the user** chooses what to attach | Every note at `note://{id}`, listed by `resources/list` and read by `resources/read` as Markdown |
| **Prompts** | The **user** picks one, like a slash command | `summarize_notes`, with an optional `tag` |

```bash
cd step-03-resources-and-prompts
npm install
npm run dev        # local server at http://localhost:5173/mcp
npm test           # 9 tests: tools, resources, tag filter, prompt, 20 concurrent creates
npm run typecheck
npm run deploy
```

## Watching the list-changed notification

Creating or deleting a note calls the handler's notify controls (`mcpHandler.notify.resourcesChanged()`), which sends `notifications/resources/list_changed` to every open `subscriptions/listen` stream. With `npm run dev` running, in two terminals:

```bash
# Terminal 1: hold a listen stream open
curl -N http://localhost:5173/mcp \
  -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' \
  -H 'mcp-protocol-version: 2026-07-28' -H 'mcp-method: subscriptions/listen' \
  -d '{"jsonrpc":"2.0","id":1,"method":"subscriptions/listen","params":{"notifications":{"resourcesListChanged":true},"_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28","io.modelcontextprotocol/clientCapabilities":{},"io.modelcontextprotocol/clientInfo":{"name":"curl","version":"1"}}}}'

# Terminal 2: create a note while terminal 1 is open
curl http://localhost:5173/mcp \
  -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' \
  -H 'mcp-protocol-version: 2026-07-28' -H 'mcp-method: tools/call' -H 'mcp-name: create_note' \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"create_note","arguments":{"title":"Test","body":"Hello"},"_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28","io.modelcontextprotocol/clientCapabilities":{},"io.modelcontextprotocol/clientInfo":{"name":"curl","version":"1"}}}}'
```

Terminal 1 first shows `notifications/subscriptions/acknowledged`, then `notifications/resources/list_changed` as soon as the note is saved. I ran this and saw both.

**Why it only reaches open streams on the same handler, and why that's fine here.** The handler's default event bus lives in one Worker copy's memory, so it only knows about listen streams that copy is holding open. A note created through another copy, or while no stream is open, notifies nobody. That's fine for this step: the notification is only a hint ("the list changed, ask again"), and the notes themselves are always in KV, so any client that calls `resources/list` again gets the right answer. Reaching every copy would need a shared bus (for example a Durable Object, step 11).

## Why MCP prompts are rarely used, and how skills differ

Prompts need the **user** to find and pick them in the app's menu, and clients show them in different ways (or not at all), so few people use them. A **skill served over MCP** (step 10) is a reusable procedure the **model** picks when the task fits, its full text loads **only when needed** (just a short description sits in context until then), and it works the same in any client that reads skills. So I keep this one prompt for step 3 and will use skills for reusable procedures from step 10.

## Tool, resource or prompt? (review of the whole server)

| Feature | Is a | Why |
| --- | --- | --- |
| `list_notes`, `get_note` | Tool | The model needs to look notes up on its own while answering |
| `create_note`, `delete_note` | Tool | They change data, so the model calls them, with annotations so the app can confirm a delete |
| `note://{id}` | Resource | Read-only content the user attaches as context, without the model deciding |
| `summarize_notes` | Prompt | A ready-made request the user starts on purpose |

**What could move:** nothing needs to. `get_note` and the `note://` resource return the same text, but on purpose: the tool is for the model and the resource for the user. If the summary became a fixed procedure used across many clients, it should become a skill in step 10.

## My decisions

- **Tags added to notes** (lowercase words, up to 5), so `summarize_notes` and `list_notes` can filter by one. The filter works per page, so a filtered page can have fewer notes than `limit`.
- **A tiny `notify.ts`** holds the handler's notifier, so the tools can announce changes without importing the handler (no circular import). It holds no request data.
- **The resource list shows the first 50 notes** to keep it small for clients.
- **The prompt tells the model to treat note text as data, not instructions**, because notes can be written by other people.

## Client support

| Client | Tools | Resources (attach a note) | Prompt (`summarize_notes`) |
| --- | --- | --- | --- |
| claude.ai | ✅ Claude used the Step 03 tools to find and summarize the notes tagged client (`claude.png`) | Not found in the + menu during my test | Not found in the + menu during my test |
| ChatGPT | ✅ Picked with @Stockroom Step 03 and summarized the notes tagged client (`chatgpt.png`) | The + menu lists the Step 03 app, which turns its tools on; I saw no separate note picker | No prompt picker seen |
| MCP Inspector | ✅ 4 tools | ✅ Lists both notes and reads one at `note://{id}` (`inspector-resource.png`) | ✅ `summarize_notes` with tag `client` returns its message (`inspector-prompt.png`) |

So today the chat apps reach my notes through the **tools**, and the **resources and prompt** are checked in the MCP Inspector (started with `npx @modelcontextprotocol/inspector --web --transport http --server-url <URL> --protocol-era modern`). Client support for resources and prompts differs and keeps changing, which is one reason step 10 uses skills instead.

Practice: 1 D, 2 A, 3 B, 4 A, 5 B, 6 A, 7 B, 8 C, 9 A, 10 B, 11 C, 12 B, 13 A, 14 D, 15 A

## Reflection

- **What I learned:** Chat apps don't all show resources and prompts yet, so tools must reach the same data.
- **What was hard and how I got past it:** I couldn't find resources and prompts in Claude's menu; I used the MCP Inspector to see and test them.
- **What I will learn next on my own:** Read lesson 17.7 on why text from customers must be treated as data, not instructions.
