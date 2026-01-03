import React from "react";
import { Box, Text } from "ink";

interface HeaderProps {
  organization: string;
  project: string;
  username: string;
}

export const Header: React.FC<HeaderProps> = ({
  organization,
  project,
  username,
}) => {
  return (
    <Box flexDirection="column" marginBottom={1}>
      <Box>
        <Text bold color="cyan">
          Bug Triage Agent
        </Text>
        <Text> - </Text>
        <Text backgroundColor="blue" color="white">
          {" "}
          READ-ONLY{" "}
        </Text>
      </Box>
      <Box gap={2}>
        <Text dimColor>
          Org: <Text color="yellow">{organization}</Text>
        </Text>
        <Text dimColor>
          Project: <Text color="yellow">{project}</Text>
        </Text>
        <Text dimColor>
          User: <Text color="green">{username}</Text>
        </Text>
      </Box>
    </Box>
  );
};
