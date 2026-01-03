import React, { useEffect } from "react";
import { Box } from "ink";
import { Dashboard } from "./Dashboard.js";
import { useTriageAgent } from "../hooks/useAgent.js";

interface AppProps {
  organization: string;
  project: string;
  username: string;
  bugLimit: number;
}

export const App: React.FC<AppProps> = (props) => {
  const { state, result, error, start } = useTriageAgent(props);

  useEffect(() => {
    start();
  }, [start]);

  return (
    <Box flexDirection="column" padding={1}>
      <Dashboard
        state={state}
        result={result}
        error={error}
        config={{
          organization: props.organization,
          project: props.project,
          username: props.username,
        }}
      />
    </Box>
  );
};
