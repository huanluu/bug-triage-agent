import { useState, useCallback } from "react";
import { runTriageAgent } from "../agent/triage-agent.js";
import { AzureDevOpsClient } from "../services/azure-devops.js";
import type { TriageResult, AgentState, AgentPhase } from "../types/index.js";

interface UseTriageAgentProps {
  organization: string;
  project: string;
  username: string;
  bugLimit: number;
}

interface UseTriageAgentReturn {
  state: AgentState;
  result: TriageResult | null;
  error: string | null;
  start: () => Promise<void>;
}

const initialState: AgentState = {
  phase: "initializing",
  progress: 0,
  currentTask: "",
  bugsLoaded: 0,
  classificationsComplete: 0,
};

export function useTriageAgent(
  props: UseTriageAgentProps
): UseTriageAgentReturn {
  const [state, setState] = useState<AgentState>(initialState);
  const [result, setResult] = useState<TriageResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const start = useCallback(async () => {
    try {
      setState((s) => ({ ...s, phase: "initializing", progress: 5 }));

      // Uses Azure CLI authentication - no PAT needed
      const client = new AzureDevOpsClient({
        organization: props.organization,
        project: props.project,
      });

      const triageResult = await runTriageAgent({
        azureDevOpsClient: client,
        organization: props.organization,
        project: props.project,
        username: props.username,
        bugLimit: props.bugLimit,
        onProgress: (phase: AgentPhase, progress: number, message?: string) => {
          setState((s) => ({
            ...s,
            phase,
            progress,
            currentTask: message || s.currentTask,
            bugsLoaded:
              phase === "classifying" ? props.bugLimit : s.bugsLoaded,
            classificationsComplete:
              phase === "completed" ? props.bugLimit : s.classificationsComplete,
          }));
        },
      });

      setResult(triageResult);
      setState((s) => ({
        ...s,
        phase: "completed",
        progress: 100,
        bugsLoaded: triageResult.bugsAnalyzed,
        classificationsComplete: triageResult.classifications.length,
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
      setState((s) => ({ ...s, phase: "error" }));
    }
  }, [props]);

  return { state, result, error, start };
}
