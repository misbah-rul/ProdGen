import { create } from 'zustand';

export type ProjectStatus = 'draft' | 'analyzing' | 'review' | 'completed';
export type DepthMode = 'standard' | 'deep';

export interface AIOutput {
  executiveSummary: string;
  backgroundContext: string;
  problemStatement: string;
  businessObjectives: string;
  userPersonas: string;
  userJourneys: string;
  detailedFunctionalRequirements: string;
  nonFunctionalRequirements: string;
  technicalArchitectureConsiderations: string;
  dataModelOverview: string;
  dependencies: string;
  assumptions: string;
  constraints: string;
  riskRegister: string;
  metricsInstrumentationPlan: string;
  experimentationPlan: string;
  rolloutStrategy: string;
  alternativesConsidered: string;
  openQuestions: string;
  postLaunchMonitoringPlan: string;
  fullPRD: string;
}

export interface KnowledgeBaseFile {
  id: string;
  name: string;
  type: string;
  content: string;
  uploadTimestamp: number;
  uploadedBy: string;
  version: number;
  tags: string[];
  previousVersions?: Omit<KnowledgeBaseFile, 'previousVersions'>[];
}

export interface MeetingMinute {
  id: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  tags: string[];
  participants: string;
  content: string;
  summary: string;
  decisions: string[];
  actionItems: string[];
  linkedAreas: string[];
  timestamp: number;
}

export interface DecisionRegistryItem {
  id: string;
  decision: string;
  date: string;
  timestamp: number;
  sourceMeetingId: string;
  sourceMeetingTitle: string;
  status: 'Active' | 'Deprecated';
}

export interface KnowledgeBaseUpdateLog {
  timestamp: number;
  decisionsAdded: number;
  actionItemsCreated: number;
  message: string;
}

export interface ResourceAllocation {
  backend: number;
  frontend: number;
  design: number;
  qa: number;
  pm: number;
  devops: number;
}

export interface PlanningInput {
  duration: number;
  durationUnit: 'weeks' | 'months';
  sprintLength: number;
  resources: ResourceAllocation;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  type: 'Feature' | 'Epic' | 'Story' | 'Task';
  role: string;
  assignee?: string;
  priority?: 'Low' | 'Medium' | 'High' | 'Critical';
  storyPoints: number;
  hours: number;
  dependencies: string[];
  status: 'To Do' | 'In Progress' | 'Done';
}

export interface Sprint {
  id: string;
  name: string;
  goal: string;
  deliverables: string[];
  tasks: Task[];
  qaStrategy: string;
}

export interface MeetingSchedule {
  id: string;
  title: string;
  type: string;
  week: number;
  duration: string;
  agenda: string;
  schedule: string;
  participants: string[];
}

export interface WorkloadDistribution {
  role: string;
  allocatedHours: number;
  capacityHours: number;
  utilizationPercentage: number;
}

export interface Plan {
  id: string;
  timestamp: number;
  input: PlanningInput;
  sprints: Sprint[];
  meetings: MeetingSchedule[];
  workload: WorkloadDistribution[];
  workloadDistribution?: Record<string, number>;
  meetingSchedule?: MeetingSchedule[];
}

export interface VersionMetadata {
  id: string;
  versionNumber: number;
  timestamp: string;
  basedOnKbVersion?: number;
  basedOnPrdVersion?: number;
  label?: string;
}

export interface PRDVersion extends VersionMetadata {
  output: Partial<AIOutput>;
}

export interface PlanVersion extends VersionMetadata {
  plan: Plan;
}

export interface Milestone {
  id: string;
  name: string;
  timestamp: number;
  kbSnapshot: KnowledgeBaseFile[];
  prdSnapshot: Partial<AIOutput>;
  planSnapshot?: Plan;
  meetingsSnapshot?: MeetingMinute[];
  decisionsSnapshot?: DecisionRegistryItem[];
}

export interface Risk {
  id: string;
  title: string;
  description: string;
  impact: 'Low' | 'Medium' | 'High' | 'Critical';
  probability: 'Low' | 'Medium' | 'High';
  mitigation: string;
  status: 'Open' | 'Mitigated' | 'Closed';
}

export interface Blocker {
  id: string;
  title: string;
  description: string;
  owner: string;
  status: 'Active' | 'Resolved';
  targetDate?: string;
}

export interface Documentation {
  prd: string;
  strategyDocs: string;
  roadmap: string;
  businessCase: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  status: ProjectStatus;
  depthMode: DepthMode;
  sourceText?: string;
  knowledgeBase: KnowledgeBaseFile[];
  meetings?: MeetingMinute[];
  decisions?: DecisionRegistryItem[];
  kbUpdateLogs?: KnowledgeBaseUpdateLog[];
  kbLastUpdated?: number;
  aiOutput?: Partial<AIOutput>;
  documentation?: Documentation;
  prdVersions: PRDVersion[];
  planVersions: PlanVersion[];
  milestones: Milestone[];
  activePlanId?: string;
  currentPrdVersionId?: string;
  risks?: Risk[];
  blockers?: Blocker[];
  executionProgress?: number;
}

interface AppState {
  user: { name: string; email: string } | null;
  projects: Project[];
  sidebarCollapsed: boolean;
  login: (email: string) => void;
  logout: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  createProject: (name: string, description: string, initialKbFiles?: KnowledgeBaseFile[]) => string;
  updateProject: (id: string, updates: Partial<Project>) => void;
  saveProjectVersion: (id: string, label?: string) => void;
  generatePlan: (projectId: string, input: PlanningInput, planData: Omit<Plan, 'id' | 'timestamp' | 'input'>) => void;
  setActivePlan: (projectId: string, planId: string) => void;
  createMilestone: (projectId: string, name: string) => void;
  setActivePrdVersion: (projectId: string, versionId: string) => void;
}

export const useStore = create<AppState>((set) => ({
  user: null,
  projects: [],
  login: (email) => set({ user: { name: email.split('@')[0], email } }),
  logout: () => set({ user: null, projects: [] }),
  createProject: (name, description, initialKbFiles = []) => {
    const id = Math.random().toString(36).substring(2, 9);
    set((state) => ({
      projects: [
        ...state.projects,
        {
          id,
          name,
          description,
          createdAt: new Date().toISOString(),
          status: 'draft',
          depthMode: 'standard',
          knowledgeBase: initialKbFiles,
          meetings: [],
          decisions: [],
          kbUpdateLogs: [],
          kbLastUpdated: initialKbFiles.length > 0 ? Date.now() : undefined,
          prdVersions: [],
          planVersions: [],
          milestones: [],
          risks: [],
          blockers: [],
          executionProgress: 0,
          documentation: {
            prd: '',
            strategyDocs: '',
            roadmap: '',
            businessCase: ''
          }
        },
      ],
    }));
    return id;
  },
  updateProject: (id, updates) =>
    set((state) => ({
      projects: state.projects.map((p) => (p.id === id ? { ...p, ...updates } : p)),
    })),
  saveProjectVersion: (id, label) =>
    set((state) => ({
      projects: state.projects.map((p) => {
        if (p.id === id && p.aiOutput) {
          const newVersion: PRDVersion = {
            id: Math.random().toString(36).substring(2, 9),
            versionNumber: p.prdVersions.length + 1,
            timestamp: new Date().toISOString(),
            output: { ...p.aiOutput },
            basedOnKbVersion: p.kbLastUpdated,
            label,
          };
          return {
            ...p,
            prdVersions: [...p.prdVersions, newVersion],
            currentPrdVersionId: newVersion.id,
          };
        }
        return p;
      }),
    })),
  generatePlan: (projectId, input, planData) =>
    set((state) => ({
      projects: state.projects.map((p) => {
        if (p.id === projectId) {
          const newPlan: Plan = {
            id: Math.random().toString(36).substring(2, 9),
            timestamp: Date.now(),
            input,
            ...planData,
          };
          const newPlanVersion: PlanVersion = {
            id: Math.random().toString(36).substring(2, 9),
            versionNumber: p.planVersions.length + 1,
            timestamp: new Date().toISOString(),
            plan: newPlan,
            basedOnPrdVersion: p.prdVersions.find(v => v.id === p.currentPrdVersionId)?.versionNumber,
            basedOnKbVersion: p.kbLastUpdated,
          };
          return {
            ...p,
            planVersions: [...p.planVersions, newPlanVersion],
            activePlanId: newPlan.id,
          };
        }
        return p;
      }),
    })),
  setActivePlan: (projectId, planId) =>
    set((state) => ({
      projects: state.projects.map((p) => (p.id === projectId ? { ...p, activePlanId: planId } : p)),
    })),
  createMilestone: (projectId, name) =>
    set((state) => ({
      projects: state.projects.map((p) => {
        if (p.id === projectId && p.aiOutput) {
          const activePlan = p.planVersions.find(v => v.plan.id === p.activePlanId)?.plan;
          const newMilestone: Milestone = {
            id: Math.random().toString(36).substring(2, 9),
            name,
            timestamp: Date.now(),
            kbSnapshot: [...p.knowledgeBase],
            prdSnapshot: { ...p.aiOutput },
            planSnapshot: activePlan ? { ...activePlan } : undefined,
            meetingsSnapshot: p.meetings ? [...p.meetings] : undefined,
            decisionsSnapshot: p.decisions ? [...p.decisions] : undefined,
          };
          return {
            ...p,
            milestones: [...p.milestones, newMilestone],
          };
        }
        return p;
      }),
    })),
  setActivePrdVersion: (projectId, versionId) =>
    set((state) => ({
      projects: state.projects.map((p) => {
        if (p.id === projectId) {
          const version = p.prdVersions.find(v => v.id === versionId);
          if (version) {
            return {
              ...p,
              currentPrdVersionId: versionId,
              aiOutput: { ...version.output },
            };
          }
        }
        return p;
      }),
    })),
}));
