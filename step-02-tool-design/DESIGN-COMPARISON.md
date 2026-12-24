# Bad tool vs good tool: delete_note

The bad version is in `src/bad-tool.example.ts` (never registered). The good version is `delete_note` in `src/tools.ts`.

| | Bad: `handle` | Good: `delete_note` |
| --- | --- | --- |
| Name | `handle`: says nothing about notes or deleting | `delete_note`: verb + object, so the model matches "remove that note" to it |
| Description | None, so the model has to guess | Says what it does, that it can't be undone, when to use it, and to call `list_notes` first for the ID |
| Input | `action: string` and `data: any`: anything passes | `id`: a required UUID, so a title or a made-up value is rejected before any code runs |
| Annotations | None | `destructiveHint: true`, so Claude and ChatGPT ask the user before deleting |
| Result | `"ok"`: no ID, nothing to check | Structured `{ deletedId }` plus a one-line summary |
| Errors | Silent `"ok"` even when nothing was deleted | A clear message: no note has that ID, call `list_notes` |
| Read and write | One tool mixes reading and deleting | Separate read tools and write tools |

## Why the good version gets called correctly more often

The model chooses a tool only from its **name, description and input schema**; it never sees the code. With `handle`, it can't tell what the tool is for, so it either never picks it or picks it for the wrong job, and the loose schema lets any wrong call through. With `delete_note`, the name and first sentence match how people ask ("delete my note about Ali"), the description tells it to look up the ID first, the schema refuses bad input, and the destructive hint makes the app confirm with the user before anything is lost.
