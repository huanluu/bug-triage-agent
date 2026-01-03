import { z } from "zod";
import type { AzureDevOpsClient } from "../services/azure-devops.js";

// Tool input schemas
export const fetchAssignedBugsSchema = z.object({
  username: z
    .string()
    .describe("Username or email to filter bugs by assignment"),
  limit: z
    .number()
    .min(1)
    .max(50)
    .default(10)
    .describe("Maximum number of bugs to fetch"),
});

export const getBugDetailsSchema = z.object({
  bugIds: z
    .array(z.number())
    .min(1)
    .max(50)
    .describe("Array of bug IDs to fetch details for"),
});

export type FetchAssignedBugsInput = z.infer<typeof fetchAssignedBugsSchema>;
export type GetBugDetailsInput = z.infer<typeof getBugDetailsSchema>;

// Tool implementations
export async function fetchAssignedBugs(
  client: AzureDevOpsClient,
  args: FetchAssignedBugsInput
) {
  try {
    const bugs = await client.fetchBugsAssignedTo(args.username, args.limit);
    return {
      success: true,
      count: bugs.length,
      bugs: bugs.map((b) => ({
        id: b.id,
        title: b.fields["System.Title"],
        state: b.fields["System.State"],
        severity: b.fields["Microsoft.VSTS.Common.Severity"],
        priority: b.fields["Microsoft.VSTS.Common.Priority"],
        description: b.fields["System.Description"]?.substring(0, 1000),
        reproSteps: b.fields["Microsoft.VSTS.TCM.ReproSteps"]?.substring(
          0,
          1000
        ),
        tags: b.fields["System.Tags"],
        areaPath: b.fields["System.AreaPath"],
        createdDate: b.fields["System.CreatedDate"],
        changedDate: b.fields["System.ChangedDate"],
      })),
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function getBugDetails(
  client: AzureDevOpsClient,
  args: GetBugDetailsInput
) {
  try {
    const bugs = await client.getWorkItemsBatch(args.bugIds);
    return {
      success: true,
      count: bugs.length,
      bugs: bugs.map((b) => ({
        id: b.id,
        title: b.fields["System.Title"],
        state: b.fields["System.State"],
        severity: b.fields["Microsoft.VSTS.Common.Severity"],
        priority: b.fields["Microsoft.VSTS.Common.Priority"],
        description: b.fields["System.Description"],
        reproSteps: b.fields["Microsoft.VSTS.TCM.ReproSteps"],
        tags: b.fields["System.Tags"],
        areaPath: b.fields["System.AreaPath"],
        iterationPath: b.fields["System.IterationPath"],
        createdBy: b.fields["System.CreatedBy"]?.displayName,
        createdDate: b.fields["System.CreatedDate"],
        changedDate: b.fields["System.ChangedDate"],
      })),
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

// Tool definitions for Claude Agent SDK
export function getToolDefinitions() {
  return [
    {
      name: "fetch_assigned_bugs",
      description:
        "Fetch bugs assigned to a specific user from Azure DevOps. READ-ONLY operation.",
      input_schema: {
        type: "object" as const,
        properties: {
          username: {
            type: "string",
            description: "Username or email to filter bugs by assignment",
          },
          limit: {
            type: "number",
            description: "Maximum number of bugs to fetch (1-50, default 10)",
            minimum: 1,
            maximum: 50,
            default: 10,
          },
        },
        required: ["username"],
      },
    },
    {
      name: "get_bug_details",
      description:
        "Get detailed information about specific bugs by their IDs. READ-ONLY operation.",
      input_schema: {
        type: "object" as const,
        properties: {
          bugIds: {
            type: "array",
            items: { type: "number" },
            description: "Array of bug IDs to fetch details for",
            minItems: 1,
            maxItems: 50,
          },
        },
        required: ["bugIds"],
      },
    },
  ];
}
