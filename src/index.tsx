#!/usr/bin/env node
import "dotenv/config";
import React from "react";
import { render } from "ink";
import meow from "meow";
import { App } from "./components/App.js";

const cli = meow(
  `
  Usage
    $ bug-triage [options]

  Options
    --org, -o          Azure DevOps organization (required)
    --project, -p      Azure DevOps project (required)
    --user, -u         Username to fetch bugs for (default: @me)
    --limit, -l        Maximum bugs to fetch (default: 10)

  Environment Variables
    AZURE_DEVOPS_ORG      Azure DevOps organization
    AZURE_DEVOPS_PROJECT  Azure DevOps project
    AZURE_DEVOPS_USER     Username for bug assignment filter

  Authentication
    - Azure DevOps: Uses Azure CLI (run 'az login' first)
    - Anthropic: Uses Claude Code session (login via Claude console)

  Examples
    $ bug-triage --org myorg --project myproject --user huanlu
    $ bug-triage -o myorg -p myproject -l 20

  Note: This tool operates in READ-ONLY mode. It will NOT modify any bugs.
`,
  {
    importMeta: import.meta,
    flags: {
      org: { type: "string", shortFlag: "o" },
      project: { type: "string", shortFlag: "p" },
      user: { type: "string", shortFlag: "u" },
      limit: { type: "number", shortFlag: "l", default: 10 },
    },
  }
);

interface AppConfig {
  organization: string;
  project: string;
  username: string;
  bugLimit: number;
}

function loadConfig(flags: typeof cli.flags): AppConfig {
  return {
    organization: flags.org || process.env.AZURE_DEVOPS_ORG || "",
    project: flags.project || process.env.AZURE_DEVOPS_PROJECT || "",
    username:
      flags.user || process.env.AZURE_DEVOPS_USER || "@me",
    bugLimit: flags.limit,
  };
}

async function main() {
  const config = loadConfig(cli.flags);

  if (!config.organization || !config.project) {
    console.error("Error: --org and --project are required");
    console.error(
      "       You can also set AZURE_DEVOPS_ORG and AZURE_DEVOPS_PROJECT environment variables"
    );
    cli.showHelp();
    process.exit(1);
  }

  render(
    <App
      organization={config.organization}
      project={config.project}
      username={config.username}
      bugLimit={config.bugLimit}
    />
  );
}

main().catch((err) => {
  console.error("Fatal error:", err.message);
  process.exit(1);
});
