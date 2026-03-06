# Bug Triage Agent

A CLI tool that fetches bugs from Azure DevOps and uses the Claude Agent SDK to automatically triage them. It classifies each bug by severity, type, priority, and effort estimate, then generates actionable insights — all rendered as a live terminal dashboard.

**Read-only** — this tool never modifies bugs in Azure DevOps.

## What It Does

1. Fetches open bugs assigned to a user from Azure DevOps (via WIQL queries)
2. Sends bug data to Claude for AI-powered analysis
3. Classifies each bug:
   - **Severity**: critical / high / medium / low / unknown
   - **Type**: functional / performance / security / ui-ux / crash / data / integration / other
   - **Priority**: immediate / high / medium / low / defer (with 0-100 score)
   - **Effort**: trivial / small / medium / large / xlarge / unknown
4. Generates aggregate insights: distributions, patterns, quick wins, recommendations
5. Displays results in a live terminal UI with progress indicators

## Prerequisites

- **Node.js** >= 18
- **Azure CLI** — logged in (`az login`)
- **Claude Agent SDK** access — requires an Anthropic API key or active Claude Code session

## Setup

```bash
# Install dependencies
npm install

# Copy and configure environment variables
cp .env.example .env
```

Edit `.env` with your Azure DevOps details:

```
AZURE_DEVOPS_ORG=your-organization
AZURE_DEVOPS_PROJECT=your-project
AZURE_DEVOPS_USER=your-username
```

Make sure you're authenticated with Azure CLI:

```bash
az login
```

## Usage

```bash
# Run in dev mode (uses tsx)
npm run dev

# Or with explicit flags
npx tsx src/index.tsx --org MyOrg --project MyProject --user user@example.com --limit 5
```

### Options

| Flag | Short | Description | Default |
|------|-------|-------------|---------|
| `--org` | `-o` | Azure DevOps organization | `AZURE_DEVOPS_ORG` env var |
| `--project` | `-p` | Azure DevOps project | `AZURE_DEVOPS_PROJECT` env var |
| `--user` | `-u` | Username to fetch bugs for | `AZURE_DEVOPS_USER` or `@me` |
| `--limit` | `-l` | Maximum bugs to fetch | `10` |

### Build and run from compiled output

```bash
npm run build
npm start
```

## Architecture

```
src/
  index.tsx              # CLI entry point (meow for arg parsing)
  agent/
    triage-agent.ts      # Orchestrates bug fetching + Claude analysis
    prompts.ts           # System prompt for the triage agent
  services/
    azure-devops.ts      # Azure DevOps REST API client (Azure CLI auth)
  tools/
    azure-devops-tools.ts # Tool definitions and implementations
  hooks/
    useAgent.ts          # React hook managing agent lifecycle
  components/
    App.tsx              # Root component
    Dashboard.tsx        # Main layout
    Header.tsx           # Org/project/user header
    Progress.tsx         # Spinner + progress bar during analysis
    TriageResults.tsx    # Bug classification table
    InsightsSummary.tsx  # Aggregate insights display
    StatusBar.tsx        # Bottom status line
  schemas/
    output-schema.ts     # JSON schema for structured output
  types/
    agent.ts             # Agent state types
    azure-devops.ts      # ADO work item types
    triage.ts            # Classification and insight types
```

**Key technologies**: [Ink](https://github.com/vadimdemedes/ink) (React for CLIs), [Claude Agent SDK](https://docs.anthropic.com/en/docs/agents), Azure DevOps REST API.

## License

MIT
