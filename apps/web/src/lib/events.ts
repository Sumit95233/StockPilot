export const DATA_CHANGED_EVENT = "stockpilot:data-changed";

export function emitDataChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(DATA_CHANGED_EVENT));
  }
}
