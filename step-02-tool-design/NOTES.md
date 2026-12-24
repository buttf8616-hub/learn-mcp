# Step 02 notes: Tool design

**Live server:** https://learn-mcp-step-02.buttf8616.workers.dev/mcp

Route: FDE Hackathon

Hours: in class 0 · at home 0.5 · total 0.5

## What I built and how to run it

Step 01's server turned into a **notes server** with four tools, storing notes in Workers KV (namespace `learn-mcp-step-02-notes`, bound as `NOTES`):

| Tool | What it does | Annotations |
| --- | --- | --- |
| `list_notes` | Lists notes (ID, title, created) with paging (`limit`, `cursor`) | read-only |
| `get_note` | Reads one note in full by its ID | read-only |
| `create_note` | Saves a new note (title up to 100, text up to 5,000 characters) | write |
| `delete_note` | Permanently deletes one note by its ID | destructive |

Every tool returns structured content plus a short text summary. A missing note or bad input returns a clear error telling the model what to do next (for example, call `list_notes`).

```bash
cd step-02-tool-design
npm install
npm run dev        # local server at http://localhost:5173/mcp
npm test           # 6 tests in the Workers runtime, including 20 concurrent create_note calls
npm run typecheck
npm run deploy
```

`DESIGN-COMPARISON.md` compares a deliberately bad tool (`src/bad-tool.example.ts`, never registered) with `delete_note`.

## My decisions

- **KV, not memory.** A Worker runs as many short-lived copies; a note in a variable would vanish on restart and other copies would never see it. KV is shared by every copy, which is why a note saved from ChatGPT showed up in Claude.
- **Title and creation time as KV metadata**, so `list_notes` needs one `list()` call instead of reading every note.
- **IDs are UUIDs** made with `crypto.randomUUID()`, and the schema only accepts a UUID, so the model can't pass a title as an ID.
- **Notes are shared by everyone for now.** There is no sign-in until step 4, which makes notes per user.
- **The repo moved out of OneDrive into WSL** (`~/learn-mcp`), because installs and tests were very slow there. Tests went from about 133 s to 44 s.

## Tool selection test (Claude and ChatGPT)

| Prompt (no tool named) | Expected | Result |
| --- | --- | --- |
| Save a note: call Ali about the March order. | `create_note` | ✅ ChatGPT |
| What notes do I have? | `list_notes` | ✅ ChatGPT and Claude (`chatgpt.png`, `claude.png`) |
| Remember that the Lahore warehouse closes at 6 pm. | `create_note` | ✅ Claude |

Practice: 1 B, 2 A, 3 B, 4 D, 5 D, 6 B, 7 D, 8 A, 9 C, 10 D, 11 A, 12 C, 13 D, 14 C, 15 B

## Reflection

- **What I learned:** Notes must live in KV, not memory, because many copies of the Worker answer calls.
- **What was hard and how I got past it:** Installs and tests were very slow in OneDrive; I moved the repo into WSL and it got much faster.
- **What I will learn next on my own:** Read lesson 17.3 on writing errors that tell the model what to do next.
