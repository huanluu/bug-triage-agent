import React from "react";
import { Box, Text } from "ink";
import { Header } from "./Header.js";
import { Progress } from "./Progress.js";
import { TriageResults } from "./TriageResults.js";
import { InsightsSummary } from "./InsightsSummary.js";
import { StatusBar } from "./StatusBar.js";
import type { AgentState, TriageResult } from "../types/index.js";

interface DashboardProps {
  state: AgentState;
  result: TriageResult | null;
  error: string | null;
  config: { organization: string; project: string; username: string };
}

export const Dashboard: React.FC<DashboardProps> = ({
  state,
  result,
  error,
  config,
}) => {
  return (
    <Box flexDirection="column" gap={1}>
      {/* Header */}
      <Header
        organization={config.organization}
        project={config.project}
        username={config.username}
      />

      {/* Progress Section */}
      {state.phase !== "completed" && !error && <Progress state={state} />}

      {/* Error Display */}
      {error && (
        <Box borderStyle="round" borderColor="red" paddingX={1}>
          <Text color="red">Error: {error}</Text>
        </Box>
      )}

      {/* Results - only show when complete */}
      {result && (
        <>
          {/* Bug Classifications */}
          <TriageResults classifications={result.classifications} />

          {/* Insights */}
          <InsightsSummary insights={result.insights} />
        </>
      )}

      {/* Status Bar */}
      <StatusBar
        phase={state.phase}
        bugsAnalyzed={result?.bugsAnalyzed ?? 0}
        progress={state.progress}
      />
    </Box>
  );
};
