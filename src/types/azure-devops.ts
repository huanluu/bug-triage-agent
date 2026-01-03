// Azure DevOps Work Item representation
export interface AzureDevOpsBug {
  id: number;
  rev: number;
  url: string;
  fields: BugFields;
}

export interface BugFields {
  "System.Id": number;
  "System.Title": string;
  "System.Description"?: string;
  "System.WorkItemType": string;
  "System.State": string;
  "System.AssignedTo"?: IdentityRef;
  "System.CreatedDate": string;
  "System.ChangedDate": string;
  "System.CreatedBy"?: IdentityRef;
  "Microsoft.VSTS.Common.Priority"?: number;
  "Microsoft.VSTS.Common.Severity"?: string;
  "System.Tags"?: string;
  "System.AreaPath"?: string;
  "System.IterationPath"?: string;
  "Microsoft.VSTS.TCM.ReproSteps"?: string;
  "Microsoft.VSTS.Common.AcceptanceCriteria"?: string;
}

export interface IdentityRef {
  displayName: string;
  uniqueName: string;
  id: string;
}

// WIQL Query Response
export interface WiqlQueryResponse {
  queryType: "flat" | "tree" | "oneHop";
  asOf: string;
  columns: WorkItemFieldReference[];
  workItems: WorkItemReference[];
}

export interface WorkItemReference {
  id: number;
  url: string;
}

export interface WorkItemFieldReference {
  referenceName: string;
  name: string;
  url: string;
}

// Batch response
export interface WorkItemsBatchResponse {
  count: number;
  value: AzureDevOpsBug[];
}
