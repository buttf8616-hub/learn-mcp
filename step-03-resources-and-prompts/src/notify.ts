import type { ServerNotifier } from "@modelcontextprotocol/server";

// The handler's notify controls, set once in index.ts when the handler is created.
// This holds a reference to the handler's notifier, never request data.
let notifier: ServerNotifier | undefined;

export function setNotifier(value: ServerNotifier): void {
	notifier = value;
}

// Tells clients with an open subscriptions/listen stream that the list of
// note resources changed, so they can call resources/list again.
export function notifyNotesChanged(): void {
	notifier?.resourcesChanged();
}
