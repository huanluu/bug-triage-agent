// Classification result for a single bug
export interface BugClassification {
  bugId: number;
  title: string;

  // Classification
  severity: SeverityLevel;
  severityReason: string;
  type: BugType;
  typeConfidence: number; // 0-1

  // Prioritization
  priority: PriorityLevel;
  priorityScore: number; // 0-100
  priorityFactors: string[];

  // Additional metadata
  affectedArea: string;
  estimatedEffort: EffortEstimate;
  keywords: string[];
}

export type SeverityLevel =
  | "critical" // System down, data loss
  | "high" // Major functionality broken
  | "medium" // Feature degraded
  | "low" // Minor issue, cosmetic
  | "unknown";

export type BugType =
  | "functional" // Feature doesn't work
  | "performance" // Slow/resource issues
  | "security" // Security vulnerability
  | "ui-ux" // Visual/usability issues
  | "crash" // Application crashes
  | "data" // Data integrity issues
  | "integration" // Third-party integration
  | "other";

export type PriorityLevel =
  | "immediate" // Fix ASAP
  | "high" // Next sprint
  | "medium" // Backlog - soon
  | "low" // Backlog - later
  | "defer"; // Consider closing

export type EffortEstimate =
  | "trivial" // < 1 hour
  | "small" // 1-4 hours
  | "medium" // 1-2 days
  | "large" // 3-5 days
  | "xlarge" // > 1 week
  | "unknown";

// Overall triage result
export interface TriageResult {
  timestamp: string;
  user: string;
  organization: string;
  project: string;

  // Source bugs
  bugsAnalyzed: number;

  // Classification results
  classifications: BugClassification[];

  // Summary insights
  insights: TriageInsights;
}

export interface TriageInsights {
  severityDistribution: Partial<Record<SeverityLevel, number>>;
  typeDistribution: Partial<Record<BugType, number>>;
  priorityDistribution: Partial<Record<PriorityLevel, number>>;

  topPriorityBugs: number[]; // Bug IDs
  potentialQuickWins: number[]; // Low effort + high impact

  recommendations: string[];
  concerns: string[];
  patterns: string[];
}
