import React from "react";
import { Box, Text } from "ink";
import type {
  BugClassification,
  SeverityLevel,
  PriorityLevel,
} from "../types/index.js";

interface TriageResultsProps {
  classifications: BugClassification[];
}

const SEVERITY_COLORS: Record<SeverityLevel, string> = {
  critical: "red",
  high: "yellow",
  medium: "blue",
  low: "green",
  unknown: "gray",
};

const PRIORITY_COLORS: Record<PriorityLevel, string> = {
  immediate: "red",
  high: "yellow",
  medium: "blue",
  low: "green",
  defer: "gray",
};

export const TriageResults: React.FC<TriageResultsProps> = ({
  classifications,
}) => {
  // Sort by priority score descending
  const sorted = [...classifications].sort(
    (a, b) => b.priorityScore - a.priorityScore
  );

  return (
    <Box flexDirection="column" borderStyle="round" paddingX={1}>
      <Box marginBottom={1}>
        <Text bold color="cyan">
          Bug Classifications ({classifications.length} bugs)
        </Text>
      </Box>

      {/* Table Header */}
      <Box gap={1}>
        <Box width={8}>
          <Text bold dimColor>
            ID
          </Text>
        </Box>
        <Box width={35}>
          <Text bold dimColor>
            Title
          </Text>
        </Box>
        <Box width={10}>
          <Text bold dimColor>
            Severity
          </Text>
        </Box>
        <Box width={10}>
          <Text bold dimColor>
            Priority
          </Text>
        </Box>
        <Box width={12}>
          <Text bold dimColor>
            Type
          </Text>
        </Box>
        <Box width={8}>
          <Text bold dimColor>
            Effort
          </Text>
        </Box>
      </Box>

      {/* Separator */}
      <Text dimColor>{"─".repeat(85)}</Text>

      {/* Table Rows */}
      {sorted.map((bug) => (
        <Box key={bug.bugId} gap={1}>
          <Box width={8}>
            <Text color="cyan">{bug.bugId}</Text>
          </Box>
          <Box width={35}>
            <Text>
              {bug.title.substring(0, 33)}
              {bug.title.length > 33 ? "..." : ""}
            </Text>
          </Box>
          <Box width={10}>
            <Text color={SEVERITY_COLORS[bug.severity]}>{bug.severity}</Text>
          </Box>
          <Box width={10}>
            <Text color={PRIORITY_COLORS[bug.priority]}>{bug.priority}</Text>
          </Box>
          <Box width={12}>
            <Text>{bug.type}</Text>
          </Box>
          <Box width={8}>
            <Text dimColor>{bug.estimatedEffort}</Text>
          </Box>
        </Box>
      ))}
    </Box>
  );
};
