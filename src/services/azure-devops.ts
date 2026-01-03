import { execSync } from "child_process";
import type {
  AzureDevOpsBug,
  WiqlQueryResponse,
  WorkItemsBatchResponse,
} from "../types/index.js";

export interface AzureDevOpsConfig {
  organization: string;
  project: string;
}

// Azure DevOps resource ID for token acquisition
const AZURE_DEVOPS_RESOURCE = "499b84ac-1321-427f-aa17-267ca6975798";

async function getAzureCliToken(): Promise<string> {
  try {
    const result = execSync(
      `az account get-access-token --resource ${AZURE_DEVOPS_RESOURCE} --query accessToken -o tsv`,
      { encoding: "utf-8", timeout: 30000 }
    );
    return result.trim();
  } catch (error) {
    throw new Error(
      `Failed to get Azure CLI token. Make sure you're logged in with 'az login'. Error: ${error}`
    );
  }
}

export class AzureDevOpsClient {
  private baseUrl: string;
  private token: string | null = null;

  constructor(private config: AzureDevOpsConfig) {
    this.baseUrl = `https://dev.azure.com/${config.organization}/${config.project}`;
  }

  private async getHeaders(): Promise<Record<string, string>> {
    if (!this.token) {
      this.token = await getAzureCliToken();
    }
    return {
      Authorization: `Bearer ${this.token}`,
      "Content-Type": "application/json",
    };
  }

  // Execute WIQL query - returns only IDs
  async queryByWiql(wiql: string, top?: number): Promise<number[]> {
    const url = `${this.baseUrl}/_apis/wit/wiql?api-version=7.1${top ? `&$top=${top}` : ""}`;
    const headers = await this.getHeaders();

    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({ query: wiql }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(
        `WIQL query failed: ${response.status} ${response.statusText} - ${text}`
      );
    }

    const data = (await response.json()) as WiqlQueryResponse;
    return data.workItems?.map((wi) => wi.id) ?? [];
  }

  // Get work items by IDs (batch)
  async getWorkItemsBatch(
    ids: number[],
    fields?: string[]
  ): Promise<AzureDevOpsBug[]> {
    if (ids.length === 0) return [];
    if (ids.length > 200) {
      throw new Error("Maximum 200 work items per batch request");
    }

    const url = `${this.baseUrl}/_apis/wit/workitemsbatch?api-version=7.1`;
    const headers = await this.getHeaders();
    const body: { ids: number[]; fields?: string[] } = { ids };

    if (fields) {
      body.fields = fields;
    }

    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(
        `Work items batch failed: ${response.status} ${response.statusText} - ${text}`
      );
    }

    const data = (await response.json()) as WorkItemsBatchResponse;
    return data.value ?? [];
  }

  // Convenience: Fetch bugs assigned to a user
  async fetchBugsAssignedTo(
    username: string,
    limit: number = 10
  ): Promise<AzureDevOpsBug[]> {
    // Use @Me if username matches the current user, otherwise use email/name
    const assignee = username === "@me" ? "@Me" : `'${username}'`;

    const wiql = `
      SELECT [System.Id]
      FROM WorkItems
      WHERE [System.WorkItemType] = 'Bug'
        AND [System.AssignedTo] = ${assignee}
        AND [System.State] NOT IN ('Closed', 'Done', 'Removed')
      ORDER BY [System.ChangedDate] DESC
    `;

    const ids = await this.queryByWiql(wiql, limit);

    if (ids.length === 0) return [];

    const fields = [
      "System.Id",
      "System.Title",
      "System.Description",
      "System.State",
      "System.AssignedTo",
      "System.CreatedDate",
      "System.ChangedDate",
      "System.CreatedBy",
      "Microsoft.VSTS.Common.Priority",
      "Microsoft.VSTS.Common.Severity",
      "System.Tags",
      "System.AreaPath",
      "System.IterationPath",
      "Microsoft.VSTS.TCM.ReproSteps",
    ];

    return this.getWorkItemsBatch(ids, fields);
  }
}
