export type AgentPhase =
  | "initializing"
  | "fetching-bugs"
  | "classifying"
  | "detecting-duplicates"
  | "generating-insights"
  | "completed"
  | "error";

export interface AgentState {
  phase: AgentPhase;
  progress: number; // 0-100
  currentTask: string;
  bugsLoaded: number;
  classificationsComplete: number;
  error?: string;
}

export interface AgentMessage {
  type: "status" | "result" | "error" | "tool_call" | "tool_result";
  content: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}
