import { query } from "@anthropic-ai/claude-agent-sdk";
import type { AzureDevOpsClient } from "../services/azure-devops.js";
import type { TriageResult, AgentPhase } from "../types/index.js";
import { TRIAGE_SYSTEM_PROMPT } from "./prompts.js";
import { fetchAssignedBugs } from "../tools/azure-devops-tools.js";

export interface TriageAgentConfig {
  azureDevOpsClient: AzureDevOpsClient;
  organization: string;
  project: string;
  username: string;
  bugLimit: number;
  onProgress?: (phase: AgentPhase, progress: number, message?: string) => void;
}

async function runClaudeQuery(prompt: string, systemPrompt: string): Promise<TriageResult> {
  try {
    const q = query({
      prompt: systemPrompt + "\n\n" + prompt,
      options: {
        maxTurns: 3,
        allowedTools: [],
      },
    });

    let result: TriageResult | undefined;
    let lastResultText = "";

    for await (const message of q) {
      // Capture result text for debugging
      if (message.type === "result" && "result" in message) {
        lastResultText = message.result || "";
      }

      if (message.type === "result") {
        if (message.subtype === "success") {
          // Use structured_output if available
          if (message.structured_output) {
            result = message.structured_output as TriageResult;
          } else if (message.result) {
            // Try to extract JSON from result text
            const resultText = message.result;
            // Look for JSON object in the response
            const jsonMatch = resultText.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
              try {
                result = JSON.parse(jsonMatch[0]) as TriageResult;
              } catch (parseError) {
                throw new Error(
                  `Failed to parse JSON from response: ${parseError}.\n\nFull response:\n${resultText}`
                );
              }
            } else {
              throw new Error(
                `No JSON found in response.\n\nFull response:\n${resultText}`
              );
            }
          }
        } else {
          // Error subtypes: error_max_turns, error_during_execution, error_max_budget_usd, error_max_structured_output_retries
          const errorMessage = message.errors.join(", ");
          throw new Error(`Claude query failed (${message.subtype}): ${errorMessage}\n\nLast response: ${lastResultText}`);
        }
      }
    }

    if (!result) {
      throw new Error(`No result received from Claude. Last response: ${lastResultText}`);
    }

    return result;
  } catch (error) {
    // Catch SDK errors and provide more context
    if (error instanceof Error) {
      throw new Error(`SDK Error: ${error.message}\n\nStack: ${error.stack}`);
    }
    throw error;
  }
}

export async function runTriageAgent(
  config: TriageAgentConfig
): Promise<TriageResult> {
  const { azureDevOpsClient, username, bugLimit, organization, project } =
    config;

  config.onProgress?.(
    "fetching-bugs",
    10,
    "Fetching bugs from Azure DevOps..."
  );

  // First, fetch bugs directly
  const bugsResult = await fetchAssignedBugs(azureDevOpsClient, {
    username,
    limit: bugLimit,
  });

  if (!bugsResult.success || !bugsResult.bugs) {
    throw new Error(`Failed to fetch bugs: ${bugsResult.error}`);
  }

  if (bugsResult.count === 0) {
    // Return empty result if no bugs found
    return {
      timestamp: new Date().toISOString(),
      user: username,
      organization,
      project,
      bugsAnalyzed: 0,
      classifications: [],
      insights: {
        severityDistribution: {},
        typeDistribution: {},
        priorityDistribution: {},
        topPriorityBugs: [],
        potentialQuickWins: [],
        recommendations: ["No bugs found assigned to this user."],
        concerns: [],
        patterns: [],
      },
    };
  }

  config.onProgress?.(
    "classifying",
    30,
    `Analyzing ${bugsResult.count} bugs...`
  );

  // Create the prompt with bug data
  const userPrompt = `
Please analyze and triage the following bugs assigned to user "${username}".

Here are the bugs to analyze:

${JSON.stringify(bugsResult.bugs, null, 2)}

For each bug:
1. Classify its severity (critical/high/medium/low/unknown) with reasoning
2. Determine bug type (functional/performance/security/ui-ux/crash/data/integration/other)
3. Assign a priority (immediate/high/medium/low/defer) with a score 0-100
4. Estimate effort required (trivial/small/medium/large/xlarge/unknown)
5. Identify the affected area and relevant keywords

Then analyze all bugs together to:
1. Calculate severity/type/priority distributions
2. Identify top priority bugs and potential quick wins
3. Generate actionable recommendations and note any concerns
4. Identify any patterns across the bugs

Return ONLY a valid JSON object (no markdown code blocks, no explanation, just raw JSON) with this exact structure:
{
  "timestamp": "${new Date().toISOString()}",
  "user": "${username}",
  "organization": "${organization}",
  "project": "${project}",
  "bugsAnalyzed": <number>,
  "classifications": [
    {
      "bugId": <number>,
      "title": "<string>",
      "severity": "<critical|high|medium|low|unknown>",
      "severityReason": "<string>",
      "type": "<functional|performance|security|ui-ux|crash|data|integration|other>",
      "typeConfidence": <0-1>,
      "priority": "<immediate|high|medium|low|defer>",
      "priorityScore": <0-100>,
      "priorityFactors": ["<string>"],
      "affectedArea": "<string>",
      "estimatedEffort": "<trivial|small|medium|large|xlarge|unknown>",
      "keywords": ["<string>"]
    }
  ],
  "insights": {
    "severityDistribution": {"<severity>": <count>},
    "typeDistribution": {"<type>": <count>},
    "priorityDistribution": {"<priority>": <count>},
    "topPriorityBugs": [<bugId>],
    "potentialQuickWins": [<bugId>],
    "recommendations": ["<string>"],
    "concerns": ["<string>"],
    "patterns": ["<string>"]
  }
}`;

  config.onProgress?.(
    "generating-insights",
    50,
    "Claude is analyzing bugs..."
  );

  // Use Claude Agent SDK for analysis
  const result = await runClaudeQuery(userPrompt, TRIAGE_SYSTEM_PROMPT);

  config.onProgress?.("completed", 100, "Triage complete!");

  return result;
}
