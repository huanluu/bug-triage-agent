import React from "react";
import { Box, Text } from "ink";
import type { AgentPhase } from "../types/index.js";

interface StatusBarProps {
  phase: AgentPhase;
  bugsAnalyzed: number;
  progress: number;
}

export const StatusBar: React.FC<StatusBarProps> = ({
  phase,
  bugsAnalyzed,
  progress,
}) => {
  const statusColor =
    phase === "completed"
      ? "green"
      : phase === "error"
        ? "red"
        : "yellow";

  return (
    <Box marginTop={1} gap={2}>
      <Text dimColor>
        Status:{" "}
        <Text color={statusColor}>
          {phase === "completed" ? "Complete" : phase}
        </Text>
      </Text>
      <Text dimColor>
        Bugs: <Text color="cyan">{bugsAnalyzed}</Text>
      </Text>
      <Text dimColor>
        Progress: <Text color="cyan">{progress}%</Text>
      </Text>
    </Box>
  );
};
