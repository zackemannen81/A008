import type { ChatTextMessage } from "./types.js";

/** At most two completed turns; classifier excerpts are distinct from full worker dialogue. */
export function currentScope(messages: readonly ChatTextMessage[], maximumChars: number | null = 1000): string {
  return JSON.stringify(messages.filter(m => m.role !== "system").slice(-4).map(m => ({
    role: m.role,
    text: maximumChars !== null && m.content.length > maximumChars ? `${m.content.slice(0, maximumChars)}… [excerpt]` : m.content,
  })));
}
