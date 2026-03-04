import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useStore, AIOutput, DepthMode, KnowledgeBaseFile, MeetingMinute, DecisionRegistryItem, KnowledgeBaseUpdateLog, PlanningInput, Plan, PRDVersion, PlanVersion, Milestone } from '../store';
import { analyzeProductIdea, regenerateSection, extractMeetingDetails, generateProjectPlan } from '../services/ai';
import { extractTextFromFile } from '../lib/fileParser';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, Upload, Wand2, CheckCircle2, RefreshCw, Download, ChevronRight, Edit3, Settings2, ChevronDown, ChevronUp, Database, Search, Filter, Clock, User, X, Calendar, Users, ListTodo, Activity, LayoutDashboard, History, GitCompare, Lock, Milestone as MilestoneIcon, FileDown, AlertCircle, Check, Plus, Zap } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import * as diff from 'diff';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx';
import { saveAs } from 'file-saver';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '../components/ui/dialog';
import { ScrollArea } from '../components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Textarea } from '../components/ui/textarea';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const SECTIONS: { key: keyof AIOutput; label: string }[] = [
  { key: 'executiveSummary', label: 'Executive Summary' },
  { key: 'backgroundContext', label: 'Background & Context' },
  { key: 'problemStatement', label: 'Problem Statement' },
  { key: 'businessObjectives', label: 'Business Objectives' },
  { key: 'userPersonas', label: 'User Personas' },
  { key: 'userJourneys', label: 'User Journeys' },
  { key: 'detailedFunctionalRequirements', label: 'Detailed Functional Requirements' },
  { key: 'nonFunctionalRequirements', label: 'Non-Functional Requirements' },
  { key: 'technicalArchitectureConsiderations', label: 'Technical Architecture Considerations' },
  { key: 'dataModelOverview', label: 'Data Model Overview' },
  { key: 'dependencies', label: 'Dependencies' },
  { key: 'assumptions', label: 'Assumptions' },
  { key: 'constraints', label: 'Constraints' },
  { key: 'riskRegister', label: 'Risk Register' },
  { key: 'metricsInstrumentationPlan', label: 'Metrics & Instrumentation Plan' },
  { key: 'experimentationPlan', label: 'Experimentation Plan' },
  { key: 'rolloutStrategy', label: 'Rollout Strategy' },
  { key: 'alternativesConsidered', label: 'Alternatives Considered' },
  { key: 'openQuestions', label: 'Open Questions' },
  { key: 'postLaunchMonitoringPlan', label: 'Post-Launch Monitoring Plan' },
];

interface Toast {
  message: string;
  type: 'success' | 'error';
  id: string;
}

export default function ProjectWorkspace() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { projects, updateProject, saveProjectVersion, generatePlan, setActivePlan, createMilestone, setActivePrdVersion, user } = useStore();
  const project = projects.find((p) => p.id === id);

  const [sourceText, setSourceText] = useState(project?.sourceText || '');
  const [depthMode, setDepthMode] = useState<DepthMode>(project?.depthMode || 'standard');
  const [activeTab, setActiveTab] = useState<'overview' | 'kb' | 'documentation' | 'planning' | 'execution' | 'versions'>('overview');
  const [activeSection, setActiveSection] = useState<keyof AIOutput>('executiveSummary');
  const [selectedSections, setSelectedSections] = useState<Set<keyof AIOutput>>(new Set(['executiveSummary']));
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState<number | null>(null);

  useEffect(() => {
    const hasSeenOnboarding = localStorage.getItem(`onboarding_${project.id}`);
    if (!hasSeenOnboarding) {
      setOnboardingStep(0);
    }
  }, [project.id]);

  const completeOnboarding = () => {
    localStorage.setItem(`onboarding_${project.id}`, 'true');
    setOnboardingStep(null);
  };

  const ONBOARDING_STEPS = [
    {
      title: "Welcome to Product Ops",
      content: "This is your project workspace. It's designed to guide you through the entire product lifecycle, from discovery to execution.",
      target: "sidebar-overview",
      position: "right" as const
    },
    {
      title: "Knowledge Base",
      content: "Upload documents, meeting notes, and research. Our AI will index everything to help you make data-driven decisions.",
      target: "sidebar-kb",
      position: "right" as const
    },
    {
      title: "Intelligent Planning",
      content: "Once your PRD is ready, use the Planning Engine to auto-generate sprints, tasks, and resource allocations.",
      target: "sidebar-planning",
      position: "right" as const
    },
    {
      title: "Execution Tracking",
      content: "Monitor your progress, track risks, and resolve blockers. This is where your product comes to life.",
      target: "sidebar-execution",
      position: "right" as const
    }
  ];

  const renderOnboarding = () => {
    if (onboardingStep === null) return null;
    const step = ONBOARDING_STEPS[onboardingStep];
    
    return (
      <div className="fixed inset-0 z-[100] pointer-events-none">
        <div className="absolute inset-0 bg-slate-900/20 backdrop-blur-[2px] pointer-events-auto" onClick={completeOnboarding} />
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="absolute z-[101] bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 w-80 pointer-events-auto"
          style={{
            left: onboardingStep === 0 ? '280px' : '280px',
            top: onboardingStep === 0 ? '100px' : 
                 onboardingStep === 1 ? '160px' :
                 onboardingStep === 2 ? '280px' : '340px'
          }}
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
              <Zap className="w-4 h-4" />
            </div>
            <h4 className="font-bold text-slate-900">{step.title}</h4>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed mb-6">
            {step.content}
          </p>
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Step {onboardingStep + 1} of {ONBOARDING_STEPS.length}</span>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={completeOnboarding} className="text-xs">Skip</Button>
              <Button size="sm" onClick={() => {
                if (onboardingStep < ONBOARDING_STEPS.length - 1) {
                  setOnboardingStep(onboardingStep + 1);
                } else {
                  completeOnboarding();
                }
              }} className="text-xs h-8">
                {onboardingStep === ONBOARDING_STEPS.length - 1 ? 'Finish' : 'Next'}
              </Button>
            </div>
          </div>
          
          {/* Arrow */}
          <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-4 h-4 bg-white border-l border-b border-slate-200 rotate-45" />
        </motion.div>
      </div>
    );
  };
  const [loadingMessage, setLoadingMessage] = useState('');
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [regenerationInstruction, setRegenerationInstruction] = useState('');
  const [editingContent, setEditingContent] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Set<keyof AIOutput>>(new Set(['executiveSummary']));

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFileType, setSelectedFileType] = useState<string>('all');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [previewFile, setPreviewFile] = useState<KnowledgeBaseFile | null>(null);

  // Meeting Upload State
  const [isMeetingDialogOpen, setIsMeetingDialogOpen] = useState(false);
  const [meetingFile, setMeetingFile] = useState<File | null>(null);
  const [meetingText, setMeetingText] = useState('');
  const [meetingDate, setMeetingDate] = useState('');
  const [meetingStartTime, setMeetingStartTime] = useState('');
  const [meetingEndTime, setMeetingEndTime] = useState('');
  const [meetingTags, setMeetingTags] = useState('');
  const [meetingParticipants, setMeetingParticipants] = useState('');
  const [isProcessingMeeting, setIsProcessingMeeting] = useState(false);
  const [previewMeeting, setPreviewMeeting] = useState<MeetingMinute | null>(null);

  // Planning Engine State
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [planningInput, setPlanningInput] = useState<PlanningInput>({
    duration: 3,
    durationUnit: 'months',
    sprintLength: 2,
    resources: {
      backend: 2,
      frontend: 2,
      design: 1,
      qa: 1,
      pm: 1,
      devops: 0,
    }
  });

  // Versioning & Comparison State
  const [compareMode, setCompareMode] = useState(false);
  const [compareVersionId, setCompareVersionId] = useState<string | null>(null);
  const [isMilestoneDialogOpen, setIsMilestoneDialogOpen] = useState(false);
  const [milestoneName, setMilestoneName] = useState('');
  const prdRef = useRef<HTMLDivElement>(null);

  // Toast State
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [meetingPreviewData, setMeetingPreviewData] = useState<MeetingMinute | null>(null);

  const addToast = (message: string, type: 'success' | 'error') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts(prev => [...prev, { message, type, id }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 5000);
  };

  useEffect(() => {
    if (!project) {
      navigate('/dashboard');
    }
  }, [project, navigate]);

  if (!project) return null;

  const handleCreateMilestone = () => {
    if (!milestoneName.trim()) return;
    createMilestone(project.id, milestoneName);
    setMilestoneName('');
    setIsMilestoneDialogOpen(false);
  };

  const renderDiff = (oldText: string, newText: string) => {
    const diffs = diff.diffWords(oldText || '', newText || '');
    return (
      <div className="whitespace-pre-wrap font-sans text-sm leading-relaxed">
        {diffs.map((part, index) => (
          <span
            key={index}
            className={
              part.added
                ? 'bg-emerald-100 text-emerald-800 px-0.5 rounded'
                : part.removed
                ? 'bg-red-100 text-red-800 line-through px-0.5 rounded'
                : ''
            }
          >
            {part.value}
          </span>
        ))}
      </div>
    );
  };

  const handleGeneratePlan = async () => {
    if (!project.aiOutput) {
      addToast('Please generate a PRD first.', 'error');
      return;
    }
    
    setIsGeneratingPlan(true);
    try {
      const kbContents = project.knowledgeBase?.map(f => f.content) || [];
      const planData = await generateProjectPlan(
        project.aiOutput,
        kbContents,
        project.decisions || [],
        project.meetings || [],
        planningInput
      );
      generatePlan(project.id, planningInput, planData);
      addToast('Project plan generated successfully!', 'success');
    } catch (error) {
      console.error(error);
      addToast('AI generation failed. Please try again.', 'error');
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  const handleAnalyze = async () => {
    if (!sourceText.trim()) {
      addToast('Please provide source material.', 'error');
      return;
    }
    
    setIsAnalyzing(true);
    setLoadingMessage('Analyzing Knowledge Base...');
    updateProject(project.id, { status: 'analyzing', sourceText, depthMode });
    
    try {
      const kbContents = project.knowledgeBase?.map(f => f.content) || [];
      const output = await analyzeProductIdea(sourceText, depthMode, kbContents, project.decisions || [], project.meetings || [], (message) => {
        setLoadingMessage(message);
      });
      updateProject(project.id, { 
        status: 'completed', 
        aiOutput: output 
      });
      saveProjectVersion(project.id);
      setActiveTab('documentation');
      addToast('PRD structure generated successfully!', 'success');
    } catch (error) {
      console.error(error);
      updateProject(project.id, { status: 'draft' });
      addToast('AI generation failed. Please try again.', 'error');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRegenerate = async () => {
    if (!regenerationInstruction.trim()) {
      addToast('Please provide instructions for regeneration.', 'error');
      return;
    }
    if (!project.aiOutput || selectedSections.size === 0) {
      addToast('Please select at least one section to regenerate.', 'error');
      return;
    }
    
    setIsRegenerating(true);
    try {
      const sectionsArray = Array.from(selectedSections);
      const currentContents: Record<string, string> = {};
      sectionsArray.forEach(sec => {
        currentContents[sec] = project.aiOutput![sec] || '';
      });
      
      const context = project.sourceText || '';
      const kbContents = project.knowledgeBase?.map(f => f.content) || [];
      const newContents = await regenerateSection(sectionsArray, currentContents, context, kbContents, project.decisions || [], project.meetings || [], regenerationInstruction);
      
      const updatedOutput = { ...project.aiOutput, ...newContents };
      updateProject(project.id, { aiOutput: updatedOutput });
      saveProjectVersion(project.id);
      setRegenerationInstruction('');
      addToast('Section(s) regenerated successfully!', 'success');
    } catch (error) {
      console.error(error);
      addToast('AI generation failed. Please try again.', 'error');
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleMeetingUpload = async () => {
    if (!meetingDate || !meetingStartTime || !meetingEndTime || !meetingTags) {
      addToast('Please fill in all required fields (Date, Start Time, End Time, Tags).', 'error');
      return;
    }

    // Validate times
    if (meetingStartTime >= meetingEndTime) {
      addToast('Start time must be before end time.', 'error');
      return;
    }

    let content = meetingText;
    if (meetingFile) {
      try {
        content = await extractTextFromFile(meetingFile);
      } catch (error) {
        addToast('Parsing failed for meeting file.', 'error');
        return;
      }
    }

    if (!content.trim()) {
      addToast('Please provide meeting content (text or file).', 'error');
      return;
    }

    setIsProcessingMeeting(true);
    try {
      const details = await extractMeetingDetails(content);
      
      const newMeetingId = Math.random().toString(36).substring(2, 9);
      const newMeeting: MeetingMinute = {
        id: newMeetingId,
        title: meetingFile ? meetingFile.name : `Meeting on ${meetingDate}`,
        date: meetingDate,
        startTime: meetingStartTime,
        endTime: meetingEndTime,
        tags: meetingTags.split(',').map(t => t.trim()).filter(Boolean),
        participants: meetingParticipants,
        content,
        summary: details.summary,
        decisions: details.decisions || [],
        actionItems: details.actionItems || [],
        linkedAreas: details.linkedAreas || [],
        timestamp: Date.now(),
      };
      
      setMeetingPreviewData(newMeeting);
    } catch (error) {
      console.error(error);
      addToast('AI extraction failed for meeting.', 'error');
    } finally {
      setIsProcessingMeeting(false);
    }
  };

  const handleConfirmMeetingSave = () => {
    if (!meetingPreviewData) return;

    const newDecisions: DecisionRegistryItem[] = (meetingPreviewData.decisions || []).map((d: string) => ({
      id: Math.random().toString(36).substring(2, 9),
      decision: d,
      date: meetingPreviewData.date,
      timestamp: Date.now(),
      sourceMeetingId: meetingPreviewData.id,
      sourceMeetingTitle: meetingPreviewData.title,
      status: 'Active' as const,
    }));

    const newLog: KnowledgeBaseUpdateLog = {
      timestamp: Date.now(),
      decisionsAdded: (meetingPreviewData.decisions || []).length,
      actionItemsCreated: (meetingPreviewData.actionItems || []).length,
      message: `Meeting "${meetingPreviewData.title}" processed.`,
    };

    updateProject(project.id, {
      meetings: [...(project.meetings || []), meetingPreviewData],
      decisions: [...(project.decisions || []), ...newDecisions],
      kbUpdateLogs: [...(project.kbUpdateLogs || []), newLog],
      kbLastUpdated: Date.now(),
    });

    setIsMeetingDialogOpen(false);
    setMeetingPreviewData(null);
    setMeetingFile(null);
    setMeetingText('');
    setMeetingDate('');
    setMeetingStartTime('');
    setMeetingEndTime('');
    setMeetingTags('');
    setMeetingParticipants('');
    addToast('Meeting processed and saved to Knowledge Base.', 'success');
  };

  const handleSaveEdit = () => {
    if (!project.aiOutput) return;
    const updatedOutput = { ...project.aiOutput, [activeSection]: editingContent };
    updateProject(project.id, { aiOutput: updatedOutput });
    saveProjectVersion(project.id);
    setIsEditing(false);
  };

  const handleExportMarkdown = () => {
    if (!project.aiOutput?.fullPRD) return;
    
    try {
      const blob = new Blob([project.aiOutput.fullPRD], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.name.replace(/\s+/g, '_')}_PRD.md`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      updateProject(project.id, { status: 'completed' });
      addToast('Markdown exported successfully!', 'success');
    } catch (error) {
      addToast('Export failed.', 'error');
    }
  };

  const handleExportPDF = async () => {
    if (!prdRef.current) return;
    
    try {
      const canvas = await html2canvas(prdRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'px',
        format: [canvas.width, canvas.height]
      });
      
      pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
      pdf.save(`${project.name.replace(/\s+/g, '_')}_PRD.pdf`);
      updateProject(project.id, { status: 'completed' });
      addToast('PDF exported successfully!', 'success');
    } catch (error) {
      addToast('Export failed.', 'error');
    }
  };

  const handleExportDOCX = async () => {
    if (!project.aiOutput?.fullPRD) return;

    try {
      // Simple markdown to docx conversion (headings and paragraphs)
      const lines = project.aiOutput.fullPRD.split('\n');
      const children = lines.map(line => {
        if (line.startsWith('# ')) {
          return new Paragraph({
            text: line.replace('# ', ''),
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 400, after: 200 },
          });
        } else if (line.startsWith('## ')) {
          return new Paragraph({
            text: line.replace('## ', ''),
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 300, after: 150 },
          });
        } else if (line.startsWith('### ')) {
          return new Paragraph({
            text: line.replace('### ', ''),
            heading: HeadingLevel.HEADING_3,
            spacing: { before: 200, after: 100 },
          });
        } else if (line.trim() === '') {
          return null;
        } else {
          return new Paragraph({
            children: [new TextRun(line)],
            spacing: { after: 120 },
            alignment: AlignmentType.LEFT,
          });
        }
      }).filter(Boolean) as Paragraph[];

      const doc = new Document({
        sections: [{
          properties: {
            page: {
              margin: {
                top: 1440, // 1 inch
                right: 1440,
                bottom: 1440,
                left: 1440,
              },
            },
          },
          children,
        }],
      });

      const blob = await Packer.toBlob(doc);
      saveAs(blob, `${project.name.replace(/\s+/g, '_')}_PRD.docx`);
      updateProject(project.id, { status: 'completed' });
      addToast('DOCX exported successfully!', 'success');
    } catch (error) {
      addToast('Export failed.', 'error');
    }
  };

  const toggleSectionSelection = (key: keyof AIOutput) => {
    const newSelection = new Set(selectedSections);
    if (newSelection.has(key)) {
      newSelection.delete(key);
    } else {
      newSelection.add(key);
    }
    setSelectedSections(newSelection);
  };

  const toggleSectionExpanded = (key: keyof AIOutput) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(key)) {
      newExpanded.delete(key);
    } else {
      newExpanded.add(key);
    }
    setExpandedSections(newExpanded);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    
    setIsUploading(true);
    setUploadProgress(0);
    const files = Array.from(e.target.files);
    const newKbFiles: KnowledgeBaseFile[] = [];
    const allowedTypes = ['pdf', 'docx', 'xlsx', 'xls', 'txt', 'md', 'csv'];
    const maxSize = 10 * 1024 * 1024; // 10MB

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const ext = file.name.split('.').pop()?.toLowerCase() || '';
        
        if (!allowedTypes.includes(ext)) {
          addToast(`File type not supported: ${file.name}`, 'error');
          continue;
        }

        if (file.size > maxSize) {
          addToast(`File too large (max 10MB): ${file.name}`, 'error');
          continue;
        }

        let content = '';
        try {
          content = await extractTextFromFile(file);
        } catch (error) {
          addToast(`Parsing failed: ${file.name}`, 'error');
          continue;
        }

        if (!content.trim()) {
          addToast(`No content extracted from: ${file.name}`, 'error');
          continue;
        }

        // Check if file already exists to handle versioning
        const existingFileIndex = project.knowledgeBase?.findIndex(f => f.name === file.name);
        
        if (existingFileIndex !== undefined && existingFileIndex !== -1) {
          const existingFile = project.knowledgeBase![existingFileIndex];
          const previousVersion = { ...existingFile };
          delete previousVersion.previousVersions;

          newKbFiles.push({
            ...existingFile,
            content,
            uploadTimestamp: Date.now(),
            version: existingFile.version + 1,
            previousVersions: [...(existingFile.previousVersions || []), previousVersion]
          });
        } else {
          newKbFiles.push({
            id: Math.random().toString(36).substring(2, 9),
            name: file.name,
            type: ext || 'unknown',
            content,
            uploadTimestamp: Date.now(),
            uploadedBy: 'Current User',
            version: 1,
            tags: [],
          });
        }
        setUploadProgress(Math.round(((i + 1) / files.length) * 100));
      }

      if (newKbFiles.length > 0) {
        // Merge new files, replacing old versions if they exist
        const updatedKb = [...(project.knowledgeBase || [])];
        newKbFiles.forEach(newFile => {
          const idx = updatedKb.findIndex(f => f.name === newFile.name);
          if (idx !== -1) {
            updatedKb[idx] = newFile;
          } else {
            updatedKb.push(newFile);
          }
        });

        updateProject(project.id, { 
          knowledgeBase: updatedKb,
          kbLastUpdated: Date.now()
        });
        addToast(`${newKbFiles.length} file(s) added to Knowledge Base.`, 'success');
      }
    } catch (error) {
      console.error(error);
      addToast('Upload failed.', 'error');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleToggleDecisionStatus = (decisionId: string) => {
    if (!project.decisions) return;
    const updatedDecisions = project.decisions.map(d => 
      d.id === decisionId ? { ...d, status: (d.status === 'Active' ? 'Deprecated' : 'Active') as 'Active' | 'Deprecated' } : d
    );
    updateProject(project.id, { decisions: updatedDecisions });
  };

  const filteredKbFiles = project.knowledgeBase?.filter(file => {
    const matchesSearch = file.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          file.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = selectedFileType === 'all' || file.type === selectedFileType;
    return matchesSearch && matchesType;
  }) || [];

  const uniqueFileTypes = Array.from(new Set(project.knowledgeBase?.map(f => f.type) || []));

  return (
    <div className="flex h-screen bg-white overflow-hidden">
      {/* Left Sidebar */}
      <aside className="w-64 border-r border-slate-200 flex flex-col bg-slate-50/50 hidden md:flex shrink-0">
        <div className="p-6 border-b border-slate-200 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold">
            P
          </div>
          <span className="font-bold text-slate-900 font-display">ProdOps</span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-1">
          {[
            { id: 'overview', label: 'Overview', icon: LayoutDashboard },
            { id: 'kb', label: 'Knowledge Base', icon: Database },
            { id: 'documentation', label: 'Documentation', icon: FileText },
            { id: 'planning', label: 'Planning', icon: Calendar },
            { id: 'execution', label: 'Execution', icon: Activity },
            { id: 'versions', label: 'Versions', icon: History },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                activeTab === tab.id 
                  ? 'bg-white text-indigo-600 shadow-sm border border-slate-200' 
                  : 'text-slate-500 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              <tab.icon className={`w-5 h-5 ${activeTab === tab.id ? 'text-indigo-600' : 'text-slate-400'}`} />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-4 border-t border-slate-200">
          <button 
            onClick={() => navigate('/dashboard')}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-slate-500 hover:text-slate-900 hover:bg-white/50 transition-all"
          >
            <ChevronRight className="w-5 h-5 rotate-180" />
            Back to Dashboard
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 flex items-center justify-around p-2 md:hidden z-50">
        {[
          { id: 'overview', icon: LayoutDashboard },
          { id: 'kb', icon: Database },
          { id: 'documentation', icon: FileText },
          { id: 'planning', icon: Calendar },
          { id: 'execution', icon: Activity },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`p-3 rounded-xl transition-all ${
              activeTab === tab.id ? 'bg-indigo-50 text-indigo-600' : 'text-slate-400'
            }`}
          >
            <tab.icon className="w-6 h-6" />
          </button>
        ))}
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        {/* Header */}
        <header className="h-16 border-b border-slate-200 bg-white flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold text-slate-900 font-display truncate max-w-[300px]">{project.name}</h1>
            <Badge variant="secondary" className="bg-slate-100 text-slate-600 border-none">
              {project.status.toUpperCase()}
            </Badge>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" className="gap-2" onClick={() => setIsMilestoneDialogOpen(true)}>
              <Lock className="w-4 h-4" /> Lock Milestone
            </Button>
            <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 text-xs font-bold border border-slate-200">
              {user?.name?.[0] || 'U'}
            </div>
          </div>
        </header>

        <AnimatePresence mode="wait">
            {activeTab === 'overview' && (
              <motion.div
                key="overview"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="h-full overflow-y-auto p-8 bg-slate-50/30"
              >
                <div className="max-w-6xl mx-auto space-y-8">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 space-y-8">
                      <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm">
                        <div className="flex items-center justify-between mb-6">
                          <h2 className="text-2xl font-bold text-slate-900 font-display">Project Operational State</h2>
                          <Badge className="bg-indigo-50 text-indigo-700 border-indigo-100 px-3 py-1">
                            {project.status.toUpperCase()}
                          </Badge>
                        </div>
                        <p className="text-slate-600 leading-relaxed text-lg">
                          {project.description || 'No project description provided. Update your project settings to add one.'}
                        </p>
                        
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 mt-10 pt-8 border-t border-slate-100">
                          <div className="space-y-1">
                            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Created</div>
                            <div className="text-sm font-semibold text-slate-900">{new Date(project.createdAt).toLocaleDateString()}</div>
                          </div>
                          <div className="space-y-1">
                            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Execution</div>
                            <div className="text-sm font-semibold text-slate-900">{project.executionProgress || 0}%</div>
                          </div>
                          <div className="space-y-1">
                            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Risks</div>
                            <div className="text-sm font-semibold text-amber-600">{project.risks?.filter(r => r.status === 'Open').length || 0} Open</div>
                          </div>
                          <div className="space-y-1">
                            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Blockers</div>
                            <div className="text-sm font-semibold text-red-600">{project.blockers?.filter(b => b.status === 'Active').length || 0} Active</div>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-6">
                        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                          <div className="flex items-center gap-3 mb-6">
                            <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                              <Database className="w-5 h-5" />
                            </div>
                            <h3 className="font-bold text-slate-900">Knowledge Base</h3>
                          </div>
                          <div className="space-y-4">
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-slate-500">Total Documents</span>
                              <span className="text-sm font-bold text-slate-900">{project.knowledgeBase.length}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-slate-500">Decisions</span>
                              <span className="text-sm font-bold text-slate-900">{project.decisions?.length || 0}</span>
                            </div>
                            <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Last Updated</span>
                              <span className="text-[10px] font-bold text-slate-900">{project.kbLastUpdated ? new Date(project.kbLastUpdated).toLocaleDateString() : 'Never'}</span>
                            </div>
                          </div>
                        </div>

                        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                          <div className="flex items-center gap-3 mb-6">
                            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
                              <Zap className="w-5 h-5" />
                            </div>
                            <h3 className="font-bold text-slate-900">Active Sprint</h3>
                          </div>
                          <div className="space-y-4">
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-slate-500">Current</span>
                              <span className="text-sm font-bold text-slate-900 truncate max-w-[100px]">
                                {project.planVersions.find(v => v.plan.id === project.activePlanId)?.plan.sprints[0]?.name || 'Not Started'}
                              </span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-slate-500">Progress</span>
                              <span className="text-sm font-bold text-indigo-600">{project.executionProgress || 0}%</span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-2">
                              <div className="h-full bg-indigo-600" style={{ width: `${project.executionProgress || 0}%` }} />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-8">
                      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                        <div className="flex items-center justify-between mb-6">
                          <h3 className="font-bold text-slate-900 flex items-center gap-2">
                            <AlertCircle className="w-5 h-5 text-red-500" />
                            Risk Highlights
                          </h3>
                          <Button variant="ghost" size="sm" onClick={() => setActiveTab('execution')} className="text-xs text-indigo-600">View All</Button>
                        </div>
                        <div className="space-y-4">
                          {(!project.risks || project.risks.length === 0) ? (
                            <div className="text-center py-6 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                              <p className="text-xs text-slate-500">No risks identified yet.</p>
                            </div>
                          ) : (
                            project.risks.slice(0, 3).map(risk => (
                              <div key={risk.id} className="p-4 rounded-xl bg-slate-50 border border-slate-100 hover:border-indigo-200 transition-colors">
                                <div className="flex items-center justify-between mb-2">
                                  <span className="text-sm font-bold text-slate-900">{risk.title}</span>
                                  <Badge className={risk.impact === 'Critical' ? 'bg-red-100 text-red-700 border-none' : 'bg-slate-200 text-slate-700 border-none'}>
                                    {risk.impact}
                                  </Badge>
                                </div>
                                <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{risk.mitigation}</p>
                              </div>
                            ))
                          )}
                        </div>
                      </div>

                      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                        <div className="flex items-center justify-between mb-6">
                          <h3 className="font-bold text-slate-900 flex items-center gap-2">
                            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                            Recent Decisions
                          </h3>
                          <Button variant="ghost" size="sm" onClick={() => setActiveTab('kb')} className="text-xs text-indigo-600">Registry</Button>
                        </div>
                        <div className="space-y-4">
                          {(!project.decisions || project.decisions.length === 0) ? (
                            <div className="text-center py-6 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                              <p className="text-xs text-slate-500">No decisions logged.</p>
                            </div>
                          ) : (
                            project.decisions.slice(0, 3).map(decision => (
                              <div key={decision.id} className="text-xs text-slate-600 border-l-2 border-indigo-200 pl-4 py-2 bg-slate-50/50 rounded-r-lg">
                                <div className="font-semibold text-slate-900 mb-1">{decision.decision}</div>
                                <div className="text-[10px] text-slate-400">{new Date(decision.timestamp).toLocaleDateString()}</div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'documentation' && (
              <motion.div
                key="documentation"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="h-full p-8 max-w-6xl mx-auto flex flex-col"
              >
                <Tabs defaultValue="prd" className="flex-1 flex flex-col overflow-hidden">
                  <div className="flex justify-between items-end mb-6">
                    <div>
                      <h2 className="text-xl font-bold text-slate-900 font-display mb-2">Project Documentation</h2>
                      <p className="text-slate-600">AI-generated and manually refined product artifacts.</p>
                    </div>
                    <TabsList className="bg-slate-100/50 p-1 rounded-xl">
                      <TabsTrigger value="prd" className="rounded-lg">PRD</TabsTrigger>
                      <TabsTrigger value="strategy" className="rounded-lg">Strategy Docs</TabsTrigger>
                      <TabsTrigger value="roadmap" className="rounded-lg">Roadmap</TabsTrigger>
                      <TabsTrigger value="business" className="rounded-lg">Business Case</TabsTrigger>
                    </TabsList>
                  </div>

                <TabsContent value="prd" className="flex-1 flex flex-col overflow-hidden m-0">
                  {!project.aiOutput ? (
                    <div className="flex-1 flex flex-col max-w-4xl mx-auto w-full">
                      <div className="mb-6">
                        <h3 className="text-lg font-bold text-slate-900 font-display mb-2">Generate PRD</h3>
                        <p className="text-sm text-slate-600">Provide source material to generate a structured PRD grounded in your knowledge base.</p>
                      </div>
                      <div className="flex-1 bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col overflow-hidden mb-6">
                        <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 flex items-center justify-between">
                          <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                            <FileText className="w-4 h-4" />
                            Source Material
                          </div>
                          <button 
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isUploading}
                            className="flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700 disabled:opacity-50"
                          >
                            <Upload className="w-4 h-4" />
                            Upload File
                          </button>
                        </div>
                        <textarea
                          value={sourceText}
                          onChange={(e) => setSourceText(e.target.value)}
                          placeholder="Paste your rough notes, meeting transcripts, or technical specs here..."
                          className="flex-1 w-full p-6 resize-none outline-none text-slate-700 leading-relaxed"
                        />
                      </div>
                      <div className="flex justify-end gap-4 items-center">
                        <div className="flex items-center gap-2 mr-4">
                          <span className="text-xs font-medium text-slate-500">Depth:</span>
                          <select 
                            value={depthMode}
                            onChange={(e) => setDepthMode(e.target.value as DepthMode)}
                            className="text-xs border border-slate-200 rounded px-2 py-1 outline-none"
                          >
                            <option value="standard">Standard</option>
                            <option value="deep">Deep Strategic</option>
                          </select>
                        </div>
                        <Button
                          onClick={handleAnalyze}
                          disabled={!sourceText.trim() || isAnalyzing}
                          className="gap-2 px-6 py-5"
                        >
                          {isAnalyzing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                          {isAnalyzing ? loadingMessage || 'Analyzing...' : 'Generate PRD'}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 flex overflow-hidden border border-slate-200 rounded-xl bg-white shadow-sm">
                      {/* Sidebar for Sections */}
                      <div className="w-64 border-r border-slate-100 flex flex-col overflow-y-auto bg-slate-50/50">
                        <div className="p-4 border-b border-slate-100">
                          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">PRD Sections</h3>
                        </div>
                        <div className="p-2 space-y-1">
                          {SECTIONS.map((section) => (
                            <button
                              key={section.key}
                              onClick={() => {
                                setActiveSection(section.key);
                                setIsEditing(false);
                                if (!expandedSections.has(section.key)) {
                                  toggleSectionExpanded(section.key);
                                }
                              }}
                              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left text-sm font-medium transition-colors ${
                                activeSection === section.key ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600 hover:bg-white/50'
                              }`}
                            >
                              <div className={`w-1.5 h-1.5 rounded-full ${project.aiOutput?.[section.key] ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                              <span className="truncate">{section.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Content Area */}
                      <div className="flex-1 flex flex-col overflow-hidden">
                        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-white">
                          <h3 className="font-bold text-slate-900">{SECTIONS.find(s => s.key === activeSection)?.label}</h3>
                          <div className="flex items-center gap-2">
                            <Button variant="outline" size="sm" onClick={() => {
                              setEditingContent(project.aiOutput?.[activeSection] || '');
                              setIsEditing(true);
                            }} disabled={isEditing}>
                              <Edit3 className="w-4 h-4 mr-2" /> Edit
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => {
                              setSelectedSections(new Set([activeSection]));
                              handleRegenerate();
                            }} disabled={isRegenerating}>
                              <RefreshCw className={`w-4 h-4 mr-2 ${isRegenerating ? 'animate-spin' : ''}`} /> Regenerate
                            </Button>
                          </div>
                        </div>
                        <div className="flex-1 overflow-y-auto p-6">
                          {isEditing ? (
                            <div className="h-full flex flex-col">
                              <textarea
                                value={editingContent}
                                onChange={(e) => setEditingContent(e.target.value)}
                                className="flex-1 w-full p-4 border border-slate-200 rounded-lg resize-none outline-none font-mono text-sm leading-relaxed"
                              />
                              <div className="flex justify-end gap-2 mt-4">
                                <Button variant="ghost" onClick={() => setIsEditing(false)}>Cancel</Button>
                                <Button onClick={handleSaveEdit}>Save Changes</Button>
                              </div>
                            </div>
                          ) : (
                            <div className="prose prose-slate max-w-none">
                              <ReactMarkdown>
                                {project.aiOutput?.[activeSection] || '*No content generated yet.*'}
                              </ReactMarkdown>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="strategy" className="flex-1 flex flex-col overflow-hidden m-0">
                  <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col flex-1 overflow-hidden p-8">
                    <div className="flex items-center gap-4 mb-8">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                        <FileText className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">Product Strategy & Vision</h3>
                        <p className="text-sm text-slate-500">Long-term alignment and strategic positioning documents.</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="p-6 rounded-2xl border border-slate-100 bg-slate-50/50 hover:border-indigo-200 transition-colors cursor-pointer group">
                        <h4 className="font-bold text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors">Market Positioning</h4>
                        <p className="text-xs text-slate-500 leading-relaxed">Detailed analysis of market fit, competitor landscape, and unique value proposition.</p>
                        <Button variant="link" className="p-0 h-auto mt-4 text-xs font-bold text-indigo-600 uppercase tracking-widest">Generate Analysis</Button>
                      </div>
                      <div className="p-6 rounded-2xl border border-slate-100 bg-slate-50/50 hover:border-indigo-200 transition-colors cursor-pointer group">
                        <h4 className="font-bold text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors">Product North Star</h4>
                        <p className="text-xs text-slate-500 leading-relaxed">Defining the core metrics and vision that will guide the product's long-term success.</p>
                        <Button variant="link" className="p-0 h-auto mt-4 text-xs font-bold text-indigo-600 uppercase tracking-widest">Define Vision</Button>
                      </div>
                    </div>
                  </div>
                </TabsContent>
                <TabsContent value="roadmap" className="flex-1 flex flex-col overflow-hidden m-0">
                  <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col flex-1 overflow-hidden p-8">
                    <div className="flex items-center gap-4 mb-8">
                      <div className="w-12 h-12 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600">
                        <Calendar className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">Strategic Roadmap</h3>
                        <p className="text-sm text-slate-500">Visualizing the journey from MVP to scale.</p>
                      </div>
                    </div>
                    <div className="flex-1 border border-dashed border-slate-200 rounded-2xl bg-slate-50/30 flex flex-col items-center justify-center text-center p-12">
                      <div className="w-16 h-16 rounded-full bg-white shadow-sm flex items-center justify-center mb-4">
                        <Clock className="w-8 h-8 text-slate-300" />
                      </div>
                      <h4 className="font-bold text-slate-900 mb-2">Roadmap Visualization Coming Soon</h4>
                      <p className="text-sm text-slate-500 max-w-xs">We're building a dynamic, AI-powered roadmap that syncs directly with your Planning tab.</p>
                    </div>
                  </div>
                </TabsContent>
                <TabsContent value="business" className="flex-1 flex flex-col overflow-hidden m-0">
                  <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col flex-1 overflow-hidden p-8">
                    <div className="flex items-center gap-4 mb-8">
                      <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                        <Activity className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">Business Case & ROI</h3>
                        <p className="text-sm text-slate-500">Financial modeling and business impact analysis.</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-6">
                      <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Est. ROI</div>
                        <div className="text-2xl font-bold text-slate-900">--</div>
                      </div>
                      <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Market Size</div>
                        <div className="text-2xl font-bold text-slate-900">--</div>
                      </div>
                      <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Payback Period</div>
                        <div className="text-2xl font-bold text-slate-900">--</div>
                      </div>
                    </div>
                    <Button className="mt-8 w-fit gap-2">
                      <Wand2 className="w-4 h-4" /> Generate Business Case
                    </Button>
                  </div>
                </TabsContent>
              </Tabs>
            </motion.div>
          )}

          {activeTab === 'kb' && (
            <motion.div
              key="kb"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="h-full p-8 max-w-6xl mx-auto flex flex-col"
            >
              <Tabs defaultValue="documents" className="flex-1 flex flex-col overflow-hidden">
                <div className="flex justify-between items-end mb-6">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900 font-display mb-2">Project Knowledge Base</h2>
                    <p className="text-slate-600">Manage documents and meetings that ground the AI's understanding.</p>
                  </div>
                  <TabsList>
                    <TabsTrigger value="documents">Documents</TabsTrigger>
                    <TabsTrigger value="meetings">Meetings</TabsTrigger>
                    <TabsTrigger value="decisions">Decisions</TabsTrigger>
                    <TabsTrigger value="timeline">Timeline</TabsTrigger>
                    <TabsTrigger value="activity">Activity Log</TabsTrigger>
                  </TabsList>
                </div>

                <TabsContent value="documents" className="flex-1 flex flex-col overflow-hidden m-0">
                  <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col flex-1 overflow-hidden">
                    <div className="p-4 border-b border-slate-200 flex items-center gap-4 bg-slate-50">
                      <div className="relative flex-1 max-w-md">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <Input 
                          placeholder="Search documents..." 
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="pl-9 bg-white"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <Filter className="w-4 h-4 text-slate-400" />
                        <select 
                          value={selectedFileType}
                          onChange={(e) => setSelectedFileType(e.target.value)}
                          className="text-sm border border-slate-200 rounded-md bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="all">All Types</option>
                          {uniqueFileTypes.map(type => (
                            <option key={type} value={type}>{type.toUpperCase()}</option>
                          ))}
                        </select>
                      </div>
                      <div className="flex-1 flex justify-end flex-col items-end gap-2">
                        <input 
                          type="file" 
                          multiple 
                          className="hidden" 
                          ref={fileInputRef}
                          onChange={handleFileUpload}
                          accept=".pdf,.docx,.pptx,.xlsx,.txt,.md,.csv"
                        />
                        <Button 
                          onClick={() => fileInputRef.current?.click()}
                          disabled={isUploading}
                          className="gap-2"
                        >
                          {isUploading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                          Upload Files
                        </Button>
                        {isUploading && (
                          <div className="w-full max-w-[200px] h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-indigo-600 transition-all duration-300" 
                              style={{ width: `${uploadProgress}%` }}
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex-1 overflow-auto">
                      <Table>
                        <TableHeader className="bg-slate-50 sticky top-0">
                          <TableRow>
                            <TableHead>File Name</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Uploaded By</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead>Version</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredKbFiles.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={6} className="text-center py-12 text-slate-500">
                                No files found in the knowledge base.
                              </TableCell>
                            </TableRow>
                          ) : (
                            filteredKbFiles.map((file) => (
                              <TableRow key={file.id}>
                                <TableCell className="font-medium flex items-center gap-2">
                                  <FileText className="w-4 h-4 text-indigo-500" />
                                  {file.name}
                                </TableCell>
                                <TableCell>
                                  <Badge variant="secondary" className="uppercase text-[10px]">{file.type}</Badge>
                                </TableCell>
                                <TableCell className="text-slate-600 flex items-center gap-1.5">
                                  <User className="w-3 h-3" />
                                  {file.uploadedBy}
                                </TableCell>
                                <TableCell className="text-slate-600">
                                  <div className="flex items-center gap-1.5">
                                    <Clock className="w-3 h-3" />
                                    {new Date(file.uploadTimestamp).toLocaleDateString()}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <Badge variant="outline">v{file.version}</Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                  <Dialog>
                                    <DialogTrigger asChild>
                                      <Button variant="ghost" size="sm" onClick={() => setPreviewFile(file)}>
                                        Preview
                                      </Button>
                                    </DialogTrigger>
                                    <DialogContent className="max-w-4xl max-h-[80vh] flex flex-col">
                                      <DialogHeader>
                                        <DialogTitle className="flex items-center gap-2">
                                          <FileText className="w-5 h-5 text-indigo-500" />
                                          {previewFile?.name}
                                          <Badge variant="secondary" className="ml-2">v{previewFile?.version}</Badge>
                                        </DialogTitle>
                                      </DialogHeader>
                                      <ScrollArea className="flex-1 mt-4 border rounded-md p-4 bg-slate-50">
                                        <pre className="text-sm font-mono whitespace-pre-wrap text-slate-700">
                                          {previewFile?.content}
                                        </pre>
                                      </ScrollArea>
                                    </DialogContent>
                                  </Dialog>
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="meetings" className="flex-1 flex flex-col overflow-hidden m-0">
                  <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col flex-1 overflow-hidden">
                    <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                      <h3 className="font-semibold text-slate-900">Meeting Minutes</h3>
                      <Dialog open={isMeetingDialogOpen} onOpenChange={setIsMeetingDialogOpen}>
                        <DialogTrigger asChild>
                          <Button className="gap-2"><Upload className="w-4 h-4" /> Upload Meeting</Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl">
                          <DialogHeader>
                            <DialogTitle>Upload Meeting Minutes</DialogTitle>
                          </DialogHeader>
                          {!meetingPreviewData ? (
                            <div className="space-y-4 mt-4">
                              <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <label className="text-sm font-medium">Date</label>
                                  <Input type="date" value={meetingDate} onChange={e => setMeetingDate(e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                  <label className="text-sm font-medium">Tags (comma separated)</label>
                                  <Input placeholder="e.g. Sprint Planning" value={meetingTags} onChange={e => setMeetingTags(e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                  <label className="text-sm font-medium">Start Time</label>
                                  <Input type="time" value={meetingStartTime} onChange={e => setMeetingStartTime(e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                  <label className="text-sm font-medium">End Time</label>
                                  <Input type="time" value={meetingEndTime} onChange={e => setMeetingEndTime(e.target.value)} />
                                </div>
                              </div>
                              <div className="space-y-2">
                                <label className="text-sm font-medium">Participants (optional)</label>
                                <Input placeholder="John, Jane..." value={meetingParticipants} onChange={e => setMeetingParticipants(e.target.value)} />
                              </div>
                              <div className="space-y-2">
                                <label className="text-sm font-medium">Meeting Content</label>
                                <Tabs defaultValue="text">
                                  <TabsList className="mb-2">
                                    <TabsTrigger value="text">Paste Text</TabsTrigger>
                                    <TabsTrigger value="file">Upload File</TabsTrigger>
                                  </TabsList>
                                  <TabsContent value="text">
                                    <Textarea 
                                      placeholder="Paste meeting transcript or notes..." 
                                      className="min-h-[150px]"
                                      value={meetingText}
                                      onChange={e => setMeetingText(e.target.value)}
                                    />
                                  </TabsContent>
                                  <TabsContent value="file">
                                    <Input type="file" onChange={e => setMeetingFile(e.target.files?.[0] || null)} accept=".txt,.md,.pdf,.docx" />
                                  </TabsContent>
                                </Tabs>
                              </div>
                              <Button 
                                className="w-full" 
                                onClick={handleMeetingUpload} 
                                disabled={isProcessingMeeting}
                              >
                                {isProcessingMeeting ? <RefreshCw className="w-4 h-4 animate-spin mr-2" /> : null}
                                {isProcessingMeeting ? 'Extracting Details...' : 'Process Meeting'}
                              </Button>
                            </div>
                          ) : (
                            <div className="space-y-4 mt-4">
                              <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                                <h4 className="font-semibold text-slate-900 mb-2">Extraction Preview</h4>
                                <div className="space-y-4">
                                  <div>
                                    <span className="text-xs font-bold text-slate-500 uppercase">Summary</span>
                                    <p className="text-sm text-slate-700 mt-1">{meetingPreviewData.summary}</p>
                                  </div>
                                  <div>
                                    <span className="text-xs font-bold text-slate-500 uppercase">Decisions ({meetingPreviewData.decisions.length})</span>
                                    <ul className="list-disc pl-4 text-sm text-slate-700 mt-1 space-y-1">
                                      {meetingPreviewData.decisions.map((d, i) => <li key={i}>{d}</li>)}
                                    </ul>
                                  </div>
                                  <div>
                                    <span className="text-xs font-bold text-slate-500 uppercase">Action Items ({meetingPreviewData.actionItems.length})</span>
                                    <ul className="list-disc pl-4 text-sm text-slate-700 mt-1 space-y-1">
                                      {meetingPreviewData.actionItems.map((a, i) => <li key={i}>{a}</li>)}
                                    </ul>
                                  </div>
                                </div>
                              </div>
                              <div className="flex gap-3">
                                <Button variant="outline" className="flex-1" onClick={() => setMeetingPreviewData(null)}>
                                  Back to Edit
                                </Button>
                                <Button className="flex-1" onClick={handleConfirmMeetingSave}>
                                  Confirm & Save
                                </Button>
                              </div>
                            </div>
                          )}
                        </DialogContent>
                      </Dialog>
                    </div>
                    <div className="flex-1 overflow-auto">
                      <Table>
                        <TableHeader className="bg-slate-50 sticky top-0">
                          <TableRow>
                            <TableHead>Title</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead>Tags</TableHead>
                            <TableHead>Decisions</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {(!project.meetings || project.meetings.length === 0) ? (
                            <TableRow>
                              <TableCell colSpan={5} className="text-center py-12 text-slate-500">
                                No meetings recorded yet.
                              </TableCell>
                            </TableRow>
                          ) : (
                            project.meetings.map((meeting) => (
                              <TableRow key={meeting.id}>
                                <TableCell className="font-medium">{meeting.title}</TableCell>
                                <TableCell className="text-slate-600">
                                  <div className="flex items-center gap-1.5">
                                    <Calendar className="w-3 h-3" />
                                    {meeting.date}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <div className="flex gap-1 flex-wrap">
                                    {meeting.tags.map(t => <Badge key={t} variant="secondary" className="text-[10px]">{t}</Badge>)}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <Badge variant="outline">{meeting.decisions.length} decisions</Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                  <Dialog>
                                    <DialogTrigger asChild>
                                      <Button variant="ghost" size="sm" onClick={() => setPreviewMeeting(meeting)}>View</Button>
                                    </DialogTrigger>
                                    <DialogContent className="max-w-3xl max-h-[80vh] flex flex-col">
                                      <DialogHeader>
                                        <DialogTitle>{previewMeeting?.title}</DialogTitle>
                                      </DialogHeader>
                                      <ScrollArea className="flex-1 mt-4 pr-4">
                                        <div className="space-y-6">
                                          {previewMeeting?.participants && (
                                            <div>
                                              <h4 className="font-semibold text-slate-900 mb-2">Participants</h4>
                                              <p className="text-slate-700 text-sm">{previewMeeting.participants}</p>
                                            </div>
                                          )}
                                          <div>
                                            <h4 className="font-semibold text-slate-900 mb-2">Summary</h4>
                                            <p className="text-slate-700 text-sm leading-relaxed">{previewMeeting?.summary}</p>
                                          </div>
                                          {previewMeeting?.decisions && previewMeeting.decisions.length > 0 && (
                                            <div>
                                              <h4 className="font-semibold text-slate-900 mb-2">Decisions</h4>
                                              <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
                                                {previewMeeting.decisions.map((d, i) => <li key={i}>{d}</li>)}
                                              </ul>
                                            </div>
                                          )}
                                          {previewMeeting?.actionItems && previewMeeting.actionItems.length > 0 && (
                                            <div>
                                              <h4 className="font-semibold text-slate-900 mb-2">Action Items</h4>
                                              <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
                                                {previewMeeting.actionItems.map((a, i) => <li key={i}>{a}</li>)}
                                              </ul>
                                            </div>
                                          )}
                                          {previewMeeting?.linkedAreas && previewMeeting.linkedAreas.length > 0 && (
                                            <div>
                                              <h4 className="font-semibold text-slate-900 mb-2">Linked Project Areas</h4>
                                              <div className="flex flex-wrap gap-2">
                                                {previewMeeting.linkedAreas.map((area, i) => (
                                                  <Badge key={i} variant="outline" className="bg-slate-50 text-slate-600 border-slate-200">
                                                    {area}
                                                  </Badge>
                                                ))}
                                              </div>
                                            </div>
                                          )}
                                        </div>
                                      </ScrollArea>
                                    </DialogContent>
                                  </Dialog>
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="decisions" className="flex-1 flex flex-col overflow-hidden m-0">
                  <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col flex-1 overflow-hidden">
                    <div className="p-4 border-b border-slate-200 bg-slate-50">
                      <h3 className="font-semibold text-slate-900">Decision Registry</h3>
                    </div>
                    <div className="flex-1 overflow-auto">
                      <Table>
                        <TableHeader className="bg-slate-50 sticky top-0">
                          <TableRow>
                            <TableHead>Decision</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead>Source Meeting</TableHead>
                            <TableHead>Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {(!project.decisions || project.decisions.length === 0) ? (
                            <TableRow>
                              <TableCell colSpan={4} className="text-center py-12 text-slate-500">
                                No decisions recorded yet.
                              </TableCell>
                            </TableRow>
                          ) : (
                            project.decisions.map((decision) => (
                              <TableRow key={decision.id}>
                                <TableCell className="font-medium text-slate-900">{decision.decision}</TableCell>
                                <TableCell className="text-slate-600">{decision.date}</TableCell>
                                <TableCell className="text-slate-600">{decision.sourceMeetingTitle}</TableCell>
                                <TableCell>
                                  <button 
                                    onClick={() => handleToggleDecisionStatus(decision.id)}
                                    className="hover:opacity-80 transition-opacity"
                                  >
                                    <Badge variant={decision.status === 'Active' ? 'default' : 'secondary'}>
                                      {decision.status}
                                    </Badge>
                                  </button>
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="timeline" className="flex-1 flex flex-col overflow-hidden m-0">
                  <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col flex-1 overflow-hidden p-6">
                    <h3 className="font-semibold text-slate-900 mb-6">Knowledge Timeline</h3>
                    <ScrollArea className="flex-1 pr-4">
                      <div className="space-y-8 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-300 before:to-transparent">
                        {(!project.meetings || project.meetings.length === 0) ? (
                          <div className="text-center py-12 text-slate-500">No events to display on timeline.</div>
                        ) : (
                          [...project.meetings].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((meeting) => (
                            <div key={meeting.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                              <div className="flex items-center justify-center w-10 h-10 rounded-full border border-white bg-indigo-100 text-indigo-600 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                                <Calendar className="w-4 h-4" />
                              </div>
                              <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                                <div className="flex items-center justify-between mb-2">
                                  <h4 className="font-bold text-slate-900">{meeting.title}</h4>
                                  <time className="text-xs font-medium text-indigo-600">{meeting.date}</time>
                                </div>
                                <p className="text-sm text-slate-600 mb-3">{meeting.summary}</p>
                                {meeting.decisions.length > 0 && (
                                  <div className="bg-slate-50 p-2 rounded border border-slate-100">
                                    <span className="text-xs font-semibold text-slate-700 block mb-1">Decisions:</span>
                                    <ul className="list-disc pl-4 text-xs text-slate-600 space-y-0.5">
                                      {meeting.decisions.map((d, i) => <li key={i}>{d}</li>)}
                                    </ul>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </ScrollArea>
                  </div>
                </TabsContent>

                <TabsContent value="activity" className="flex-1 flex flex-col overflow-hidden m-0">
                  <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col flex-1 overflow-hidden p-6">
                    <h3 className="font-semibold text-slate-900 mb-6 flex items-center gap-2">
                      <Activity className="w-5 h-5 text-indigo-500" />
                      Knowledge Base Update Log
                    </h3>
                    <ScrollArea className="flex-1 pr-4">
                      <div className="space-y-4">
                        {(!project.kbUpdateLogs || project.kbUpdateLogs.length === 0) ? (
                          <div className="text-center py-12 text-slate-500">No updates recorded yet.</div>
                        ) : (
                          [...project.kbUpdateLogs].sort((a, b) => b.timestamp - a.timestamp).map((log, index) => (
                            <div key={index} className="flex items-start gap-4 p-4 rounded-lg border border-slate-100 bg-slate-50">
                              <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 shrink-0 mt-0.5">
                                <Database className="w-4 h-4" />
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="font-medium text-slate-900">{log.message}</span>
                                  <span className="text-xs text-slate-500">{new Date(log.timestamp).toLocaleString()}</span>
                                </div>
                                <div className="flex gap-3 text-sm text-slate-600 mt-2">
                                  <span className="flex items-center gap-1">
                                    <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                                      +{log.decisionsAdded} Decisions
                                    </Badge>
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Badge variant="secondary" className="bg-blue-100 text-blue-700 hover:bg-blue-100">
                                      +{log.actionItemsCreated} Action Items
                                    </Badge>
                                  </span>
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </ScrollArea>
                  </div>
                </TabsContent>
              </Tabs>
            </motion.div>
          )}

          {activeTab === 'planning' && project.aiOutput && (
            <motion.div
              key="planning"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="h-full overflow-y-auto p-8 bg-slate-50"
            >
              <div className="max-w-6xl mx-auto space-y-8">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 font-display">Intelligent Planning Engine</h2>
                    <p className="text-slate-600 mt-1">Auto-generate sprints, tasks, and meeting schedules based on your PRD.</p>
                  </div>
                  {project.planVersions && project.planVersions.length > 0 && (
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-lg">
                        {project.planVersions.map((v) => (
                          <button
                            key={v.id}
                            onClick={() => setActivePlan(project.id, v.plan.id)}
                            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                              project.activePlanId === v.plan.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            v{v.versionNumber}
                          </button>
                        ))}
                      </div>
                      <Button onClick={() => setActivePlan(project.id, '')} variant="outline" className="gap-2 h-9">
                        <RefreshCw className="w-4 h-4" />
                        Regenerate Plan
                      </Button>
                    </div>
                  )}
                </div>

                {(!project.planVersions || project.planVersions.length === 0 || !project.activePlanId) ? (
                  <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
                    <h3 className="text-lg font-semibold text-slate-900 mb-6">Planning Parameters</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">Project Timeline Duration</label>
                          <div className="flex gap-2">
                            <Input 
                              type="number" 
                              value={planningInput.duration} 
                              onChange={(e) => setPlanningInput({...planningInput, duration: parseInt(e.target.value) || 0})}
                              className="w-24"
                            />
                            <select 
                              value={planningInput.durationUnit}
                              onChange={(e) => setPlanningInput({...planningInput, durationUnit: e.target.value as 'weeks' | 'months'})}
                              className="flex-1 border border-slate-200 rounded-md bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
                            >
                              <option value="weeks">Weeks</option>
                              <option value="months">Months</option>
                            </select>
                          </div>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">Sprint Length (Weeks)</label>
                          <Input 
                            type="number" 
                            value={planningInput.sprintLength} 
                            onChange={(e) => setPlanningInput({...planningInput, sprintLength: parseInt(e.target.value) || 0})}
                          />
                        </div>
                      </div>
                      <div className="space-y-4">
                        <h4 className="text-sm font-medium text-slate-700">Resources</h4>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs text-slate-500 mb-1">Backend Devs</label>
                            <Input type="number" value={planningInput.resources.backend} onChange={(e) => setPlanningInput({...planningInput, resources: {...planningInput.resources, backend: parseInt(e.target.value) || 0}})} />
                          </div>
                          <div>
                            <label className="block text-xs text-slate-500 mb-1">Frontend Devs</label>
                            <Input type="number" value={planningInput.resources.frontend} onChange={(e) => setPlanningInput({...planningInput, resources: {...planningInput.resources, frontend: parseInt(e.target.value) || 0}})} />
                          </div>
                          <div>
                            <label className="block text-xs text-slate-500 mb-1">UI/UX Designers</label>
                            <Input type="number" value={planningInput.resources.design} onChange={(e) => setPlanningInput({...planningInput, resources: {...planningInput.resources, design: parseInt(e.target.value) || 0}})} />
                          </div>
                          <div>
                            <label className="block text-xs text-slate-500 mb-1">QA Engineers</label>
                            <Input type="number" value={planningInput.resources.qa} onChange={(e) => setPlanningInput({...planningInput, resources: {...planningInput.resources, qa: parseInt(e.target.value) || 0}})} />
                          </div>
                          <div>
                            <label className="block text-xs text-slate-500 mb-1">Product Managers</label>
                            <Input type="number" value={planningInput.resources.pm} onChange={(e) => setPlanningInput({...planningInput, resources: {...planningInput.resources, pm: parseInt(e.target.value) || 0}})} />
                          </div>
                          <div>
                            <label className="block text-xs text-slate-500 mb-1">DevOps</label>
                            <Input type="number" value={planningInput.resources.devops} onChange={(e) => setPlanningInput({...planningInput, resources: {...planningInput.resources, devops: parseInt(e.target.value) || 0}})} />
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="mt-8 flex justify-end">
                      <Button 
                        onClick={handleGeneratePlan} 
                        disabled={isGeneratingPlan}
                        className="gap-2"
                      >
                        {isGeneratingPlan ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                        {isGeneratingPlan ? 'Generating Plan...' : 'Generate Project Plan'}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Tabs defaultValue="sprints" className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                      <TabsList>
                        <TabsTrigger value="sprints">Sprint Board</TabsTrigger>
                        <TabsTrigger value="timeline">Timeline View</TabsTrigger>
                        <TabsTrigger value="workload">Workload Distribution</TabsTrigger>
                        <TabsTrigger value="meetings">Meeting Schedule</TabsTrigger>
                      </TabsList>
                      <div className="text-sm text-slate-500">
                        {(() => {
                          const planVersion = project.planVersions.find(v => v.plan.id === project.activePlanId);
                          return (
                            <span>
                              Generated on {new Date(planVersion?.timestamp || 0).toLocaleString()} 
                              {planVersion?.basedOnPrdVersion && ` (Based on PRD v${planVersion.basedOnPrdVersion})`}
                            </span>
                          );
                        })()}
                      </div>
                    </div>
                    
                    <TabsContent value="sprints" className="p-6 m-0">
                      <div className="space-y-8">
                        {project.planVersions.find(v => v.plan.id === project.activePlanId)?.plan.sprints.map((sprint, idx) => (
                          <div key={idx} className="border border-slate-200 rounded-lg overflow-hidden">
                            <div className="bg-slate-50 p-4 border-b border-slate-200">
                              <h3 className="font-bold text-lg text-slate-900">{sprint.name}</h3>
                              <p className="text-sm text-slate-600 mt-1"><span className="font-semibold">Goal:</span> {sprint.goal}</p>
                              {sprint.qaStrategy && <p className="text-sm text-slate-600 mt-1"><span className="font-semibold">QA Strategy:</span> {sprint.qaStrategy}</p>}
                            </div>
                            <div className="p-0">
                              <Table>
                                <TableHeader>
                                  <TableRow>
                                    <TableHead>Type</TableHead>
                                    <TableHead>Task</TableHead>
                                    <TableHead>Role</TableHead>
                                    <TableHead>Effort</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {sprint.tasks.map((task, tIdx) => (
                                    <TableRow key={tIdx}>
                                      <TableCell>
                                        <Badge variant="outline" className={
                                          task.type === 'Epic' ? 'bg-purple-50 text-purple-700' :
                                          task.type === 'Feature' ? 'bg-blue-50 text-blue-700' :
                                          task.type === 'Story' ? 'bg-emerald-50 text-emerald-700' :
                                          'bg-slate-50 text-slate-700'
                                        }>{task.type}</Badge>
                                      </TableCell>
                                      <TableCell>
                                        <div className="font-medium text-slate-900">{task.title}</div>
                                        <div className="text-xs text-slate-500 mt-1">{task.description}</div>
                                      </TableCell>
                                      <TableCell><Badge variant="secondary">{task.role}</Badge></TableCell>
                                      <TableCell className="text-sm text-slate-600">
                                        {task.storyPoints} pts ({task.hours}h)
                                      </TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            </div>
                          </div>
                        ))}
                      </div>
                    </TabsContent>

                    <TabsContent value="timeline" className="p-6 m-0">
                      <div className="space-y-6">
                        {project.planVersions.find(v => v.plan.id === project.activePlanId)?.plan.sprints.map((sprint, idx) => (
                          <div key={idx} className="relative pl-8 pb-8 border-l-2 border-indigo-100 last:border-l-0 last:pb-0">
                            <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-indigo-600 border-4 border-white shadow-sm"></div>
                            <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
                              <h3 className="font-bold text-lg text-slate-900">{sprint.name}</h3>
                              <p className="text-sm text-slate-600 mt-1 mb-4">{sprint.goal}</p>
                              
                              <div className="space-y-3">
                                {sprint.deliverables.map((del, dIdx) => (
                                  <div key={dIdx} className="flex items-start gap-2">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                                    <span className="text-sm text-slate-700">{del}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </TabsContent>

                    <TabsContent value="workload" className="p-6 m-0">
                      <div className="space-y-8">
                        <div className="bg-slate-50 rounded-2xl p-8 border border-slate-100">
                          <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                            <Users className="w-5 h-5 text-indigo-600" />
                            Resource Allocation Matrix
                          </h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {(() => {
                              const plan = project.planVersions.find(v => v.plan.id === project.activePlanId)?.plan;
                              if (!plan) return null;
                              
                              // Use workloadDistribution if available, otherwise fallback to workload array
                              const distribution = plan.workloadDistribution || {};
                              const displayData = Object.keys(distribution).length > 0 
                                ? Object.entries(distribution) 
                                : (plan.workload || []).map(w => [w.role, w.allocatedHours]);

                              return displayData.map(([role, hours]) => (
                                <div key={role} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                                  <div className="flex items-center justify-between mb-4">
                                    <span className="text-sm font-bold text-slate-900 uppercase tracking-widest">{role}</span>
                                    <Badge className="bg-indigo-50 text-indigo-700 border-none">{hours}h Total</Badge>
                                  </div>
                                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                    <div className="h-full bg-indigo-600" style={{ width: `${Math.min(((hours as number) / 160) * 100, 100)}%` }} />
                                  </div>
                                  <div className="flex justify-between mt-2">
                                    <span className="text-[10px] text-slate-400 font-bold uppercase">Utilization</span>
                                    <span className="text-[10px] text-indigo-600 font-bold uppercase">{Math.round(((hours as number) / 160) * 100)}%</span>
                                  </div>
                                </div>
                              ));
                            })()}
                          </div>
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="meetings" className="p-6 m-0">
                      <div className="space-y-6">
                        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                          <div className="p-6 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                            <h3 className="font-bold text-slate-900 flex items-center gap-2">
                              <Calendar className="w-5 h-5 text-indigo-600" />
                              Operational Meeting Cadence
                            </h3>
                            <Button variant="outline" size="sm" className="h-8 gap-2">
                              <Plus className="w-3 h-3" /> Add Meeting
                            </Button>
                          </div>
                          <div className="divide-y divide-slate-100">
                            {(() => {
                              const plan = project.planVersions.find(v => v.plan.id === project.activePlanId)?.plan;
                              const meetings = plan?.meetingSchedule || (plan?.meetings || []).map(m => ({
                                week: 1,
                                type: m.title,
                                participants: m.participants,
                                duration: m.schedule,
                                agenda: 'Operational review and alignment.'
                              }));

                              return meetings.map((meeting, idx) => (
                                <div key={idx} className="p-6 hover:bg-slate-50 transition-colors flex items-center justify-between">
                                  <div className="flex items-center gap-6">
                                    <div className="w-12 h-12 rounded-xl bg-indigo-50 flex flex-col items-center justify-center text-indigo-600 shrink-0">
                                      <span className="text-[10px] font-bold uppercase tracking-tighter">Week</span>
                                      <span className="text-lg font-bold leading-none">{meeting.week}</span>
                                    </div>
                                    <div>
                                      <div className="text-sm font-bold text-slate-900">{meeting.type}</div>
                                      <div className="text-xs text-slate-500 mt-1 flex items-center gap-3">
                                        <span className="flex items-center gap-1"><User className="w-3 h-3" /> {meeting.participants.join(', ')}</span>
                                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {meeting.duration}</span>
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-4">
                                    <div className="text-right">
                                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Agenda Focus</div>
                                      <div className="text-xs font-semibold text-slate-700">{meeting.agenda}</div>
                                    </div>
                                    <Button variant="ghost" size="sm">
                                      <ChevronRight className="w-4 h-4 text-slate-400" />
                                    </Button>
                                  </div>
                                </div>
                              ));
                            })()}
                          </div>
                        </div>
                      </div>
                    </TabsContent>
                  </Tabs>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'execution' && (
            <motion.div
              key="execution"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="h-full overflow-y-auto p-8 bg-slate-50/30"
            >
              <div className="max-w-6xl mx-auto space-y-8">
                <div className="flex justify-between items-end mb-6">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 font-display mb-2">Execution Tracking</h2>
                    <p className="text-slate-600">Monitor tasks, manage risks, and resolve blockers in real-time.</p>
                  </div>
                  <div className="flex gap-3">
                    <Button variant="outline" className="gap-2">
                      <Plus className="w-4 h-4" /> Add Blocker
                    </Button>
                    <Button className="gap-2">
                      <RefreshCw className="w-4 h-4" /> Sync with Jira
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2 space-y-8">
                    {/* Task Tracking */}
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                      <div className="p-6 border-b border-slate-200 flex items-center justify-between">
                        <h3 className="font-bold text-slate-900 flex items-center gap-2">
                          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                          Active Sprint Tasks
                        </h3>
                        <Badge variant="secondary" className="bg-slate-100 text-slate-600">
                          {project.planVersions.find(v => v.plan.id === project.activePlanId)?.plan.sprints[0]?.tasks.length || 0} Tasks
                        </Badge>
                      </div>
                      <div className="divide-y divide-slate-100">
                        {project.planVersions.find(v => v.plan.id === project.activePlanId)?.plan.sprints[0]?.tasks.map(task => (
                          <div key={task.id} className="p-4 hover:bg-slate-50 transition-colors flex items-center justify-between group">
                            <div className="flex items-center gap-4">
                              <div className={`w-2 h-2 rounded-full ${
                                task.status === 'Done' ? 'bg-emerald-500' :
                                task.status === 'In Progress' ? 'bg-indigo-500' :
                                'bg-slate-300'
                              }`} />
                              <div>
                                <div className="text-sm font-semibold text-slate-900">{task.title}</div>
                                <div className="text-[10px] text-slate-500 uppercase tracking-wider mt-0.5">{task.assignee} • {task.priority}</div>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <Badge variant="outline" className="text-[10px] font-bold uppercase tracking-widest">
                                {task.status}
                              </Badge>
                              <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100 transition-opacity">
                                <ChevronRight className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Status Updates */}
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                      <h3 className="font-bold text-slate-900 mb-6 flex items-center gap-2">
                        <Activity className="w-5 h-5 text-indigo-600" />
                        Operational Status Updates
                      </h3>
                      <div className="space-y-6">
                        <div className="flex gap-4">
                          <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                            <Zap className="w-5 h-5 text-amber-500" />
                          </div>
                          <div className="flex-1 bg-slate-50 rounded-2xl p-4 border border-slate-100">
                            <textarea 
                              placeholder="Post a status update..."
                              className="w-full bg-transparent border-none outline-none text-sm text-slate-700 resize-none h-20"
                            />
                            <div className="flex justify-between items-center mt-2 pt-2 border-t border-slate-200/50">
                              <div className="flex gap-2">
                                <Badge variant="outline" className="cursor-pointer hover:bg-white transition-colors">On Track</Badge>
                                <Badge variant="outline" className="cursor-pointer hover:bg-white transition-colors">At Risk</Badge>
                              </div>
                              <Button size="sm" className="h-8">Post Update</Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-8">
                    {/* Blockers */}
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                      <h3 className="font-bold text-slate-900 mb-6 flex items-center gap-2">
                        <Lock className="w-5 h-5 text-red-500" />
                        Active Blockers
                      </h3>
                      <div className="space-y-4">
                        {(!project.blockers || project.blockers.filter(b => b.status === 'Active').length === 0) ? (
                          <div className="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                            <p className="text-xs text-slate-500">No active blockers.</p>
                          </div>
                        ) : (
                          project.blockers.filter(b => b.status === 'Active').map(blocker => (
                            <div key={blocker.id} className="p-4 rounded-xl border border-red-100 bg-red-50/30">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-bold text-slate-900">{blocker.title}</span>
                                <Badge className="bg-red-100 text-red-700 border-none">CRITICAL</Badge>
                              </div>
                              <p className="text-xs text-slate-600 mb-3">{blocker.description}</p>
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Owner: {blocker.owner}</span>
                                <Button variant="link" size="sm" className="h-auto p-0 text-red-600 text-[10px] font-bold uppercase">Resolve</Button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Risk Matrix Summary */}
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                      <h3 className="font-bold text-slate-900 mb-6 flex items-center gap-2">
                        <AlertCircle className="w-5 h-5 text-amber-500" />
                        Risk Matrix
                      </h3>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { label: 'Critical', count: project.risks?.filter(r => r.impact === 'Critical').length || 0, color: 'bg-red-500' },
                          { label: 'High', count: project.risks?.filter(r => r.impact === 'High').length || 0, color: 'bg-orange-500' },
                          { label: 'Medium', count: project.risks?.filter(r => r.impact === 'Medium').length || 0, color: 'bg-yellow-500' },
                        ].map(stat => (
                          <div key={stat.label} className="bg-slate-50 p-3 rounded-xl text-center border border-slate-100">
                            <div className={`w-2 h-2 rounded-full mx-auto mb-2 ${stat.color}`} />
                            <div className="text-lg font-bold text-slate-900">{stat.count}</div>
                            <div className="text-[10px] text-slate-400 uppercase font-bold">{stat.label}</div>
                          </div>
                        ))}
                      </div>
                      <Button variant="outline" className="w-full mt-6 text-xs" onClick={() => setActiveTab('execution')}>
                        Manage Full Risk Register
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'versions' && (
            <motion.div
              key="versions"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="h-full overflow-y-auto p-8 bg-slate-50"
            >
              <div className="max-w-6xl mx-auto space-y-8">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 font-display">Project History & Versions</h2>
                    <p className="text-slate-600 mt-1">Track every version of your PRD, Planning, and System Snapshots.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2 space-y-6">
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                      <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
                        <MilestoneIcon className="w-5 h-5 text-indigo-600" />
                        <h3 className="font-bold text-slate-900">Locked Milestones (Snapshots)</h3>
                      </div>
                      <div className="divide-y divide-slate-100">
                        {project.milestones.length === 0 ? (
                          <div className="p-8 text-center text-slate-500 italic">No milestones locked yet.</div>
                        ) : (
                          [...project.milestones].reverse().map((m) => (
                            <div key={m.id} className="p-4 hover:bg-slate-50 transition-colors">
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                  <Badge className="bg-indigo-600 text-white">{m.name}</Badge>
                                  <span className="text-xs text-slate-500">{new Date(m.timestamp).toLocaleString()}</span>
                                </div>
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  className="text-xs gap-1 h-8"
                                  onClick={() => {
                                    updateProject(project.id, {
                                      knowledgeBase: [...m.kbSnapshot],
                                      aiOutput: { ...m.prdSnapshot },
                                      meetings: m.meetingsSnapshot ? [...m.meetingsSnapshot] : project.meetings,
                                      decisions: m.decisionsSnapshot ? [...m.decisionsSnapshot] : project.decisions,
                                    });
                                    addToast(`Restored to milestone: ${m.name}`, 'success');
                                  }}
                                >
                                  <RefreshCw className="w-3 h-3" />
                                  Restore
                                </Button>
                              </div>
                              <div className="grid grid-cols-3 gap-4 text-[10px] text-slate-500 uppercase font-semibold tracking-wider">
                                <div>KB: {m.kbSnapshot.length} Files</div>
                                <div>PRD: {m.prdSnapshot.fullPRD ? 'Generated' : 'Draft'}</div>
                                <div>Plan: {m.planSnapshot ? 'Generated' : 'None'}</div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                      <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
                        <GitCompare className="w-5 h-5 text-indigo-600" />
                        <h3 className="font-bold text-slate-900">Historical Comparison Mode</h3>
                      </div>
                      <div className="p-6">
                        <div className="flex items-center gap-4 mb-6">
                          <div className="flex-1">
                            <label className="block text-xs font-medium text-slate-500 mb-1">Base Version</label>
                            <select 
                              className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm"
                              value={project.currentPrdVersionId || ''}
                              onChange={(e) => setActivePrdVersion(project.id, e.target.value)}
                            >
                              {project.prdVersions.map(v => (
                                <option key={v.id} value={v.id}>v{v.versionNumber} - {new Date(v.timestamp).toLocaleDateString()}</option>
                              ))}
                            </select>
                          </div>
                          <div className="flex-1">
                            <label className="block text-xs font-medium text-slate-500 mb-1">Compare With</label>
                            <select 
                              className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm"
                              value={compareVersionId || ''}
                              onChange={(e) => setCompareVersionId(e.target.value)}
                            >
                              <option value="">Select version...</option>
                              {project.prdVersions.filter(v => v.id !== project.currentPrdVersionId).map(v => (
                                <option key={v.id} value={v.id}>v{v.versionNumber} - {new Date(v.timestamp).toLocaleDateString()}</option>
                              ))}
                            </select>
                          </div>
                          <Button 
                            variant={compareMode ? "secondary" : "default"}
                            onClick={() => setCompareMode(!compareMode)}
                            disabled={!compareVersionId}
                            className="mt-5"
                          >
                            {compareMode ? 'Exit Comparison' : 'Compare Versions'}
                          </Button>
                        </div>

                        {compareMode && compareVersionId && (
                          <div className="space-y-8">
                            {SECTIONS.map((section) => {
                              const baseContent = project.aiOutput?.[section.key] || '';
                              const compareContent = project.prdVersions.find(v => v.id === compareVersionId)?.output[section.key] || '';
                              
                              if (baseContent === compareContent) return null;

                              return (
                                <div key={section.key} className="border border-slate-100 rounded-lg p-4">
                                  <h4 className="font-bold text-slate-900 mb-3">{section.label}</h4>
                                  {renderDiff(compareContent, baseContent)}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                      <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
                        <History className="w-5 h-5 text-indigo-600" />
                        <h3 className="font-bold text-slate-900">PRD Versions</h3>
                      </div>
                      <div className="p-4 space-y-3">
                        {[...project.prdVersions].reverse().map((v) => (
                          <div 
                            key={v.id} 
                            onClick={() => setActivePrdVersion(project.id, v.id)}
                            className={`p-3 rounded-lg border cursor-pointer transition-all ${
                              project.currentPrdVersionId === v.id 
                                ? 'border-indigo-600 bg-indigo-50' 
                                : 'border-slate-100 hover:border-slate-200'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="font-bold text-sm">Version {v.versionNumber}</span>
                              <Badge variant="outline" className="text-[10px]">
                                {new Date(v.timestamp).toLocaleDateString()}
                              </Badge>
                            </div>
                            <p className="text-[10px] text-slate-500">
                              Based on KB: {v.basedOnKbVersion ? new Date(v.basedOnKbVersion).toLocaleTimeString() : 'Initial'}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Full Screen Loading Overlay */}
        {isAnalyzing && (
          <div className="absolute inset-0 bg-white/90 backdrop-blur-sm z-50 flex flex-col items-center justify-center">
            <div className="w-20 h-20 relative mb-8">
              <div className="absolute inset-0 border-4 border-indigo-100 rounded-full"></div>
              <div className="absolute inset-0 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"></div>
              <Wand2 className="absolute inset-0 m-auto w-8 h-8 text-indigo-600 animate-pulse" />
            </div>
            <h2 className="text-3xl font-bold text-slate-900 font-display mb-3">
              {depthMode === 'deep' ? 'Deep Strategic Analysis' : 'Analyzing Document'}
            </h2>
            <p className="text-slate-600 max-w-md text-center mb-8 text-lg">
              Extracting core concepts, identifying risks, and structuring your comprehensive PRD...
            </p>
            
            <div className="flex flex-col items-center gap-2">
              <div className="text-sm font-mono text-indigo-600 font-semibold bg-indigo-50 px-4 py-1.5 rounded-full">
                {loadingMessage || 'Generating Strategic Document...'}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Toast Notifications */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg border ${
                toast.type === 'success' 
                  ? 'bg-emerald-50 border-emerald-100 text-emerald-800' 
                  : 'bg-red-50 border-red-100 text-red-800'
              }`}
            >
              {toast.type === 'success' ? (
                <Check className="w-5 h-5 text-emerald-500" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-500" />
              )}
              <span className="text-sm font-medium">{toast.message}</span>
              <button 
                onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
                className="ml-2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      {renderOnboarding()}
    </div>
  );
}
