import type React from "react";

export type OutputNode = React.ReactNode;

export interface HistoryEntry {
  id: string;
  command: string;
  output: OutputNode;
}


export type PageName = "home" | "experience" | "projects";

export interface TerminalState {
  history: HistoryEntry[];
  currentPage: PageName;
}

export type TerminalAction =
  | { type: "RUN_COMMAND"; entry: HistoryEntry }
  | { type: "CLEAR" }
  | { type: "NAVIGATE"; page: PageName; entry: HistoryEntry };
