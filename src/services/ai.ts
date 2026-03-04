import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function extractMeetingDetails(content: string) {
  const prompt = `
You are an expert AI assistant. Analyze the following meeting transcript or notes and extract key information.

Provide the output in JSON format exactly matching this schema:
{
  "summary": "A concise summary of the meeting.",
  "decisions": ["Decision 1", "Decision 2"],
  "actionItems": ["Action Item 1", "Action Item 2"],
  "linkedAreas": ["Area 1", "Area 2"]
}

Meeting Content:
"""
${content}
"""
`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-pro-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const text = response.text;
    if (!text) throw new Error('No response from AI');
    
    return JSON.parse(text);
  } catch (error) {
    console.error('Error extracting meeting details:', error);
    throw error;
  }
}

export async function analyzeProductIdea(
  sourceText: string, 
  depthMode: 'standard' | 'deep',
  knowledgeBase: string[],
  decisions: any[] = [],
  meetings: any[] = [],
  onProgress?: (message: string) => void
) {
  const isDeep = depthMode === 'deep';
  const wordCountTarget = isDeep ? "2000-4000 words" : "1500-2000 words";
  const depthDescription = isDeep 
    ? "Expanded strategic analysis, more edge cases, deeper technical and business reasoning."
    : "Clear, structured, but concise.";

  const kbContext = knowledgeBase.length > 0 
    ? `\n\nPROJECT KNOWLEDGE BASE:\n${knowledgeBase.join('\n\n---\n\n')}`
    : '';

  const decisionsContext = decisions.length > 0
    ? `\n\nDECISION REGISTRY (HIGHEST PRIORITY CONTEXT):\n${decisions.map(d => `- [${d.status}] ${d.decision} (Date: ${d.date}, Source: ${d.sourceMeetingTitle})`).join('\n')}`
    : '';

  const meetingsContext = meetings.length > 0
    ? `\n\nMEETING MINUTES:\n${meetings.map(m => `--- Meeting: ${m.title} (${m.date}) ---\nSummary: ${m.summary}\nDecisions: ${m.decisions.join(', ')}\nAction Items: ${m.actionItems.join(', ')}`).join('\n\n')}`
    : '';

  const prompt = `
You are an expert, highly strategic Product Manager. Analyze the following product idea, document, or knowledge base and generate a structured Product Requirements Document (PRD) breakdown.

MODE: ${depthMode.toUpperCase()} (${depthDescription})
TARGET LENGTH: ${wordCountTarget}

CRITICAL INSTRUCTIONS:
1. PRD GENERATION ENGINE UPGRADE:
   - The final PRD must be extremely detailed, specific, and context-aware.
   - You MUST adhere to the target length of ${wordCountTarget}.
   - Each section MUST include (where applicable): Explicit assumptions, Edge cases, Dependencies, Tradeoffs, Technical considerations, User scenarios, Non-functional requirements, Metrics definitions with formulas, Risk mitigation strategies, Rollout strategy, and Monitoring plan.

2. FORMATTING & LAYOUT (STRICT):
   - Use clean typographic hierarchy in Markdown.
   - H1 for Title, H2 for Major Sections, H3 for Sub-sections.
   - Ensure professional alignment (left aligned).
   - Tables MUST have clear headers and alternating row logic (use standard Markdown tables).
   - No uneven spacing or merged bullet formatting errors.
   - Proper paragraph separation (double newline).
   - Avoid large blank spaces.

3. KNOWLEDGE BASE GROUNDING & DECISION PRIORITY:
   - You MUST ONLY use information from the provided Source Text, Project Knowledge Base, Meeting Minutes, and the Decision Registry.
   - AI MUST CONSIDER MEETING DECISIONS (Decision Registry) AS HIGHER PRIORITY CONTEXT OVER OLDER DOCUMENTS.
   - If something is not found in the knowledge base, you MUST mark it as: "Assumption – Requires Validation". Do not invent facts.

4. PRD STRUCTURE (STRICT FORMAT):
   Generate the output in JSON format exactly matching this schema. Each field should contain comprehensive Markdown text.
   {
     "executiveSummary": "...",
     "backgroundContext": "From knowledge base...",
     "problemStatement": "Deep, structured...",
     "businessObjectives": "...",
     "userPersonas": "...",
     "userJourneys": "...",
     "detailedFunctionalRequirements": "...",
     "nonFunctionalRequirements": "...",
     "technicalArchitectureConsiderations": "...",
     "dataModelOverview": "...",
     "dependencies": "...",
     "assumptions": "...",
     "constraints": "...",
     "riskRegister": "Table format...",
     "metricsInstrumentationPlan": "...",
     "experimentationPlan": "...",
     "rolloutStrategy": "...",
     "alternativesConsidered": "...",
     "openQuestions": "...",
     "postLaunchMonitoringPlan": "...",
     "fullPRD": "A comprehensive PRD combining all elements into a cohesive, massive document (${wordCountTarget}) formatted in Markdown with proper H1, H2, H3 hierarchy."
   }

Source Text:
"""
${sourceText}
"""${kbContext}${decisionsContext}${meetingsContext}
`;

  try {
    if (onProgress) onProgress("Analyzing Knowledge Base...");
    
    const responseStream = await ai.models.generateContentStream({
      model: 'gemini-3.1-pro-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    if (onProgress) onProgress("Structuring Requirements...");

    let fullText = '';
    for await (const chunk of responseStream) {
      if (chunk.text) {
        fullText += chunk.text;
      }
    }

    if (onProgress) onProgress("Generating Strategic Document...");

    if (!fullText) throw new Error('No response from AI');
    
    const parsed = JSON.parse(fullText);
    
    // Word count validation
    const wordCount = parsed.fullPRD.split(/\s+/).length;
    console.log(`Generated PRD Word Count: ${wordCount}`);
    
    return parsed;
  } catch (error) {
    console.error('Error analyzing product idea:', error);
    throw error;
  }
}

export async function regenerateSection(
  sections: string[], 
  currentContents: Record<string, string>, 
  context: string, 
  knowledgeBase: string[],
  decisions: any[] = [],
  meetings: any[] = [],
  instructions: string
) {
  const sectionsList = sections.join(', ');
  let currentContentStr = '';
  for (const [key, val] of Object.entries(currentContents)) {
    currentContentStr += `\n--- ${key} ---\n${val}\n`;
  }

  const kbContext = knowledgeBase.length > 0 
    ? `\n\nPROJECT KNOWLEDGE BASE:\n${knowledgeBase.join('\n\n---\n\n')}`
    : '';

  const decisionsContext = decisions.length > 0
    ? `\n\nDECISION REGISTRY (HIGHEST PRIORITY CONTEXT):\n${decisions.map(d => `- [${d.status}] ${d.decision} (Date: ${d.date}, Source: ${d.sourceMeetingTitle})`).join('\n')}`
    : '';

  const meetingsContext = meetings.length > 0
    ? `\n\nMEETING MINUTES:\n${meetings.map(m => `--- Meeting: ${m.title} (${m.date}) ---\nSummary: ${m.summary}\nDecisions: ${m.decisions.join(', ')}\nAction Items: ${m.actionItems.join(', ')}`).join('\n\n')}`
    : '';

  const prompt = `
You are an expert Product Manager. You are revising specific section(s) of a PRD.

Section(s) to revise: ${sectionsList}

Current Content:
"""
${currentContentStr}
"""

Overall Knowledge Base Context:
"""
${context}
"""${kbContext}${decisionsContext}${meetingsContext}

User Instructions for Revision:
"""
${instructions}
"""

CRITICAL INSTRUCTIONS:
- You MUST ONLY use information from the Overall Knowledge Base Context, Project Knowledge Base, Meeting Minutes, and Decision Registry.
- AI MUST CONSIDER MEETING DECISIONS (Decision Registry) AS HIGHER PRIORITY CONTEXT OVER OLDER DOCUMENTS.
- If something is not found, mark it as: "Assumption – Requires Validation".
- Reference previous decisions where applicable.

FORMATTING & LAYOUT (STRICT):
- Use clean typographic hierarchy in Markdown.
- H2 for Major Sections, H3 for Sub-sections.
- Ensure professional alignment (left aligned).
- Tables MUST have clear headers and alternating row logic (use standard Markdown tables).
- No uneven spacing or merged bullet formatting errors.
- Proper paragraph separation (double newline).
- Avoid large blank spaces.

- Provide the output in JSON format, where the keys are the section names (${sectionsList}) and the values are the revised Markdown content for each section.
`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-pro-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const text = response.text;
    if (!text) throw new Error('No response from AI');
    
    return JSON.parse(text);
  } catch (error) {
    console.error('Error regenerating section:', error);
    throw error;
  }
}

export async function generateProjectPlan(
  prd: any,
  knowledgeBase: string[],
  decisions: any[],
  meetings: any[],
  planningInput: any
) {
  const kbContext = knowledgeBase.length > 0 
    ? `\n\nPROJECT KNOWLEDGE BASE:\n${knowledgeBase.join('\n\n---\n\n')}`
    : '';

  const decisionsContext = decisions.length > 0
    ? `\n\nDECISION REGISTRY (HIGHEST PRIORITY CONTEXT):\n${decisions.map(d => `- [${d.status}] ${d.decision} (Date: ${d.date}, Source: ${d.sourceMeetingTitle})`).join('\n')}`
    : '';

  const meetingsContext = meetings.length > 0
    ? `\n\nMEETING MINUTES:\n${meetings.map(m => `--- Meeting: ${m.title} (${m.date}) ---\nSummary: ${m.summary}\nDecisions: ${m.decisions.join(', ')}\nAction Items: ${m.actionItems.join(', ')}`).join('\n\n')}`
    : '';

  const prompt = `
You are an expert Technical Project Manager and Agile Coach.
Your task is to auto-generate a comprehensive project plan including sprints, tasks, tickets, and a meeting schedule based on the provided PRD, timeline, and resources.

PLANNING INPUTS:
- Project Timeline Duration: ${planningInput.duration} ${planningInput.durationUnit}
- Sprint Length: ${planningInput.sprintLength} weeks
- Resources Available:
  - Backend Developers: ${planningInput.resources.backend}
  - Frontend Developers: ${planningInput.resources.frontend}
  - UI/UX Designers: ${planningInput.resources.design}
  - QA Engineers: ${planningInput.resources.qa}
  - Product Manager: ${planningInput.resources.pm}
  - DevOps: ${planningInput.resources.devops}

PRD CONTEXT:
${JSON.stringify(prd, null, 2)}
${kbContext}${decisionsContext}${meetingsContext}

REQUIREMENTS:
1. Sprint Plan: Create Sprint 0 (Discovery & Setup) and subsequent sprints to fit the timeline. Include Sprint Goals and Deliverables.
2. Task Breakdown: Break down work into Feature -> Epic -> Story -> Task. Assign tasks to roles (e.g., "Backend Developer"), estimate effort in Story Points and Hours, and list dependencies (use task IDs).
3. Workload Distribution: Ensure workload aligns with the resource count. Do not over-allocate.
4. QA Planning: Include testing strategy per sprint, regression cycles, and UAT scheduling in the sprint's qaStrategy.
5. Meeting Schedule: Auto-generate a schedule for Sprint Planning, Daily Standups, Sprint Review, Retrospective, and Stakeholder Demo.

OUTPUT FORMAT (JSON ONLY):
{
  "sprints": [
    {
      "id": "sprint-0",
      "name": "Sprint 0: Discovery & Setup",
      "goal": "...",
      "deliverables": ["..."],
      "qaStrategy": "...",
      "tasks": [
        {
          "id": "task-1",
          "title": "...",
          "description": "...",
          "type": "Epic", // or Feature, Story, Task
          "role": "Backend Developer",
          "storyPoints": 5,
          "hours": 40,
          "dependencies": [], // array of task ids
          "status": "To Do"
        }
      ]
    }
  ],
  "meetings": [
    {
      "id": "meeting-1",
      "title": "Daily Standup",
      "type": "Daily Standup",
      "schedule": "Every weekday at 10:00 AM",
      "participants": ["Backend Developer", "Frontend Developer", "QA Engineer", "Product Manager"]
    }
  ],
  "workload": [
    {
      "role": "Backend Developer",
      "allocatedHours": 120,
      "capacityHours": 160,
      "utilizationPercentage": 75
    }
  ]
}
`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-pro-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const text = response.text;
    if (!text) throw new Error('No response from AI');
    
    return JSON.parse(text);
  } catch (error) {
    console.error('Error generating project plan:', error);
    throw error;
  }
}
