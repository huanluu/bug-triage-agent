import React from "react";
import { Box, Text } from "ink";
import type { TriageInsights } from "../types/index.js";

interface InsightsSummaryProps {
  insights: TriageInsights;
}

export const InsightsSummary: React.FC<InsightsSummaryProps> = ({
  insights,
}) => {
  return (
    <Box flexDirection="column" borderStyle="round" paddingX={1}>
      <Box marginBottom={1}>
        <Text bold color="cyan">
          Triage Insights
        </Text>
      </Box>

      {/* Distribution Summary */}
      <Box gap={4} marginBottom={1}>
        <Box flexDirection="column">
          <Text bold dimColor>
            Severity
          </Text>
          {Object.entries(insights.severityDistribution).map(
            ([level, count]) => (
              <Text key={level} dimColor>
                {level}: <Text color="cyan">{count}</Text>
              </Text>
            )
          )}
        </Box>

        <Box flexDirection="column">
          <Text bold dimColor>
            Priority
          </Text>
          {Object.entries(insights.priorityDistribution).map(
            ([level, count]) => (
              <Text key={level} dimColor>
                {level}: <Text color="cyan">{count}</Text>
              </Text>
            )
          )}
        </Box>

        <Box flexDirection="column">
          <Text bold dimColor>
            Type
          </Text>
          {Object.entries(insights.typeDistribution).map(([type, count]) => (
            <Text key={type} dimColor>
              {type}: <Text color="cyan">{count}</Text>
            </Text>
          ))}
        </Box>
      </Box>

      {/* Top Priority */}
      {insights.topPriorityBugs.length > 0 && (
        <Box flexDirection="column" marginBottom={1}>
          <Text bold color="red">
            Top Priority Bugs:
          </Text>
          <Text>{insights.topPriorityBugs.map((id) => `#${id}`).join(", ")}</Text>
        </Box>
      )}

      {/* Quick Wins */}
      {insights.potentialQuickWins.length > 0 && (
        <Box flexDirection="column" marginBottom={1}>
          <Text bold color="green">
            Quick Wins (low effort, high value):
          </Text>
          <Text>
            {insights.potentialQuickWins.map((id) => `#${id}`).join(", ")}
          </Text>
        </Box>
      )}

      {/* Recommendations */}
      {insights.recommendations.length > 0 && (
        <Box flexDirection="column" marginBottom={1}>
          <Text bold>Recommendations:</Text>
          {insights.recommendations.map((rec, i) => (
            <Text key={i} dimColor>
              * {rec}
            </Text>
          ))}
        </Box>
      )}

      {/* Concerns */}
      {insights.concerns.length > 0 && (
        <Box flexDirection="column" marginBottom={1}>
          <Text bold color="yellow">
            Concerns:
          </Text>
          {insights.concerns.map((concern, i) => (
            <Text key={i} color="yellow">
              ! {concern}
            </Text>
          ))}
        </Box>
      )}

      {/* Patterns */}
      {insights.patterns.length > 0 && (
        <Box flexDirection="column">
          <Text bold>Patterns Observed:</Text>
          {insights.patterns.map((pattern, i) => (
            <Text key={i} dimColor italic>
              * {pattern}
            </Text>
          ))}
        </Box>
      )}
    </Box>
  );
};
