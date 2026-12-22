import TypedCommand from "./TypedCommand";
import type { HistoryEntry as Entry } from "../types/terminal";

export default function HistoryEntry({ entry, classic }: { entry: Entry; classic: boolean }) {
  return (
    <div className="space-y-2">
      {entry.command && (classic || entry.command !== "home") && (
        <div className="terminal-code flex gap-2 break-all">
          <span className="text-[var(--t-accent)] select-none">$</span>
          {classic ? <TypedCommand text={entry.command} /> : entry.command}
        </div>
      )}
      <div className="text-base leading-relaxed">{entry.output}</div>
    </div>
  );
}
