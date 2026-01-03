import React from "react";
import { Box, Text } from "ink";
import { Spinner, ProgressBar } from "@inkjs/ui";
import type { AgentState, AgentPhase } from "../types/index.js";

interface ProgressProps {
  state: AgentState;
}

const PHASE_LABELS: Record<AgentPhase, string> = {
  initializing: "Initializing agent...",
  "fetching-bugs": "Fetching bugs from Azure DevOps...",
  classifying: "Classifying bugs...",
  "detecting-duplicates": "Detecting potential duplicates...",
  "generating-insights": "Generating insights...",
  completed: "Triage complete!",
  error: "Error occurred",
};

export const Progress: React.FC<ProgressProps> = ({ state }) => {
  return (
    <Box flexDirection="column" gap={1} borderStyle="round" paddingX={1}>
      <Box gap={1}>
        {state.phase !== "completed" && state.phase !== "error" && <Spinner />}
        <Text>{PHASE_LABELS[state.phase]}</Text>
      </Box>

      <ProgressBar value={state.progress} />

      {state.currentTask && <Text dimColor>Current: {state.currentTask}</Text>}

      <Box gap={2}>
        <Text dimColor>
          Bugs loaded: <Text color="cyan">{state.bugsLoaded}</Text>
        </Text>
        <Text dimColor>
          Classified: <Text color="cyan">{state.classificationsComplete}</Text>
        </Text>
      </Box>
    </Box>
  );
};
