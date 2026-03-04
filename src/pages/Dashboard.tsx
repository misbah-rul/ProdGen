import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore, KnowledgeBaseFile, PlanningInput } from '../store';
import { extractTextFromFile } from '../lib/fileParser';
import { motion } from 'framer-motion';
import { Plus, Folder, Clock, MoreVertical, Upload, X, FileText, Database, ArrowRight, Zap, RefreshCw } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';

export default function Dashboard() {
  const { projects, createProject, user } = useStore();
  const navigate = useNavigate();
  const [isCreating, setIsCreating] = useState(false);
  const [creationStep, setCreationStep] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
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
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setSelectedFiles((prev) => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const processFiles = async (files: File[]): Promise<KnowledgeBaseFile[]> => {
    const processedFiles: KnowledgeBaseFile[] = [];
    for (const file of files) {
      const ext = file.name.split('.').pop()?.toLowerCase();
      const content = await extractTextFromFile(file);

      processedFiles.push({
        id: Math.random().toString(36).substring(2, 9),
        name: file.name,
        type: ext || 'unknown',
        content,
        uploadTimestamp: Date.now(),
        uploadedBy: user?.name || 'Unknown User',
        version: 1,
        tags: [],
      });
    }
    return processedFiles;
  };

  const handleCreateProject = async () => {
    if (newProjectName) {
      setIsProcessing(true);
      try {
        const kbFiles = await processFiles(selectedFiles);
        const id = createProject(newProjectName, newProjectDesc, kbFiles);
        // Also update the project with the initial planning input if needed
        // For now, the store's createProject doesn't take planning input, 
        // but we can update it immediately after.
        navigate(`/project/${id}`);
      } catch (error) {
        console.error("Failed to process files", error);
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const renderCreationWizard = () => {
    return (
      <Dialog open={isCreating} onOpenChange={(open) => {
        if (!open) {
          setIsCreating(false);
          setCreationStep(1);
          setSelectedFiles([]);
          setNewProjectName('');
          setNewProjectDesc('');
        }
      }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-display">Create New Project</DialogTitle>
            <div className="flex items-center gap-2 mt-2">
              {[1, 2, 3, 4].map((step) => (
                <div 
                  key={step} 
                  className={`h-1.5 flex-1 rounded-full transition-all ${
                    creationStep >= step ? 'bg-indigo-600' : 'bg-slate-100'
                  }`}
                />
              ))}
            </div>
          </DialogHeader>

          <div className="py-6 min-h-[300px]">
            {creationStep === 1 && (
              <motion.div 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-4"
              >
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-slate-900">Project Identity</h3>
                  <p className="text-sm text-slate-500">Define the core purpose of your project.</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Project Name</label>
                  <Input
                    required
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    placeholder="e.g., Mobile App Redesign"
                    className="py-6 text-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                  <Textarea
                    value={newProjectDesc}
                    onChange={(e) => setNewProjectDesc(e.target.value)}
                    placeholder="Briefly describe what this project is about..."
                    className="h-32 resize-none"
                  />
                </div>
              </motion.div>
            )}

            {creationStep === 2 && (
              <motion.div 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-4"
              >
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-slate-900">Knowledge Base</h3>
                  <p className="text-sm text-slate-500">Upload initial documents to ground the AI in your project context.</p>
                </div>
                
                <div 
                  className="border-2 border-dashed border-slate-200 rounded-xl p-10 flex flex-col items-center justify-center bg-slate-50/50 hover:bg-slate-50 transition-colors cursor-pointer group"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <div className="w-12 h-12 rounded-full bg-white shadow-sm border border-slate-100 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <Upload className="w-6 h-6 text-indigo-600" />
                  </div>
                  <span className="text-sm text-slate-900 font-semibold">Click to upload files</span>
                  <span className="text-xs text-slate-500 mt-1">PDF, DOCX, PPTX, XLSX, TXT, MD</span>
                  <input 
                    type="file" 
                    multiple 
                    className="hidden" 
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept=".pdf,.docx,.pptx,.xlsx,.txt,.md"
                  />
                </div>

                {selectedFiles.length > 0 && (
                  <div className="mt-4 space-y-2 max-h-40 overflow-y-auto pr-2">
                    {selectedFiles.map((file, idx) => (
                      <div key={idx} className="flex items-center justify-between bg-white border border-slate-200 p-3 rounded-xl shadow-sm">
                        <div className="flex items-center gap-3 overflow-hidden">
                          <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600 shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div className="overflow-hidden">
                            <div className="text-sm font-medium text-slate-900 truncate">{file.name}</div>
                            <div className="text-[10px] text-slate-500 uppercase">{(file.size / 1024).toFixed(1)} KB</div>
                          </div>
                        </div>
                        <button 
                          type="button" 
                          onClick={() => removeFile(idx)}
                          className="text-slate-400 hover:text-red-500 transition-colors p-2"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {creationStep === 3 && (
              <motion.div 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-6"
              >
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-slate-900">Team & Timeline</h3>
                  <p className="text-sm text-slate-500">Set the operational parameters for planning.</p>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Timeline</h4>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Duration</label>
                      <div className="flex gap-2">
                        <Input 
                          type="number" 
                          value={planningInput.duration} 
                          onChange={(e) => setPlanningInput({...planningInput, duration: parseInt(e.target.value) || 0})}
                          className="w-20"
                        />
                        <select 
                          value={planningInput.durationUnit}
                          onChange={(e) => setPlanningInput({...planningInput, durationUnit: e.target.value as 'weeks' | 'months'})}
                          className="flex-1 border border-slate-200 rounded-md bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="weeks">Weeks</option>
                          <option value="months">Months</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Sprint Length (Weeks)</label>
                      <Input 
                        type="number" 
                        value={planningInput.sprintLength} 
                        onChange={(e) => setPlanningInput({...planningInput, sprintLength: parseInt(e.target.value) || 0})}
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Resources</h4>
                    <div className="grid grid-cols-2 gap-3">
                      {Object.entries(planningInput.resources).map(([role, count]) => (
                        <div key={role}>
                          <label className="block text-[10px] font-medium text-slate-500 uppercase mb-1">{role}</label>
                          <Input 
                            type="number" 
                            value={count} 
                            onChange={(e) => setPlanningInput({
                              ...planningInput, 
                              resources: {
                                ...planningInput.resources, 
                                [role]: parseInt(e.target.value) || 0
                              }
                            })} 
                            className="h-8 text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {creationStep === 4 && (
              <motion.div 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-6"
              >
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-slate-900">Review Summary</h3>
                  <p className="text-sm text-slate-500">Confirm your project settings before initializing.</p>
                </div>

                <div className="bg-slate-50 rounded-xl p-6 border border-slate-100 space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Project</div>
                      <div className="font-semibold text-slate-900">{newProjectName}</div>
                      <div className="text-sm text-slate-600 mt-1 line-clamp-2">{newProjectDesc || 'No description'}</div>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setCreationStep(1)} className="text-indigo-600">Edit</Button>
                  </div>

                  <div className="grid grid-cols-2 gap-8 pt-4 border-t border-slate-200">
                    <div>
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Knowledge Base</div>
                      <div className="text-sm text-slate-900 font-medium">{selectedFiles.length} Files Uploaded</div>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Timeline</div>
                      <div className="text-sm text-slate-900 font-medium">{planningInput.duration} {planningInput.durationUnit}</div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-4 bg-indigo-50 rounded-xl border border-indigo-100">
                  <Zap className="w-5 h-5 text-indigo-600 shrink-0" />
                  <p className="text-xs text-indigo-900">
                    AI will automatically analyze your Knowledge Base and prepare initial documentation structures upon creation.
                  </p>
                </div>
              </motion.div>
            )}
          </div>

          <DialogFooter className="border-t border-slate-100 pt-4">
            <div className="flex justify-between w-full">
              <Button 
                variant="ghost" 
                onClick={() => {
                  if (creationStep > 1) setCreationStep(creationStep - 1);
                  else setIsCreating(false);
                }}
              >
                {creationStep === 1 ? 'Cancel' : 'Back'}
              </Button>
              <Button 
                onClick={() => {
                  if (creationStep < 4) setCreationStep(creationStep + 1);
                  else handleCreateProject();
                }}
                disabled={creationStep === 1 && !newProjectName || isProcessing}
                className="gap-2 min-w-[120px]"
              >
                {isProcessing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Initializing...
                  </>
                ) : (
                  <>
                    {creationStep === 4 ? 'Create Project' : 'Continue'}
                    {creationStep < 4 && <ArrowRight className="w-4 h-4" />}
                  </>
                )}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-end mb-12">
        <div>
          <h1 className="text-4xl font-bold text-slate-900 font-display">Command Center</h1>
          <p className="text-slate-500 mt-2 text-lg">Manage your product operations and strategic initiatives.</p>
        </div>
        <Button
          onClick={() => setIsCreating(true)}
          className="gap-2 px-6 py-6 text-lg shadow-lg shadow-indigo-200"
        >
          <Plus className="w-5 h-5" />
          New Project
        </Button>
      </div>

      {isCreating && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 mb-8"
        >
          <h2 className="text-lg font-semibold text-slate-900 mb-4 font-display">Create New Project</h2>
          <form onSubmit={handleCreateProject} className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-slate-700 mb-1">Project Name</label>
              <input
                type="text"
                id="name"
                required
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                placeholder="e.g., Mobile App Redesign"
              />
            </div>
            <div>
              <label htmlFor="desc" className="block text-sm font-medium text-slate-700 mb-1">Description (Optional)</label>
              <textarea
                id="desc"
                value={newProjectDesc}
                onChange={(e) => setNewProjectDesc(e.target.value)}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all resize-none h-24"
                placeholder="Briefly describe what this project is about..."
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Initial Knowledge Base Upload</label>
              <p className="text-xs text-slate-500 mb-2">Upload documents (PDF, DOCX, PPTX, XLSX, TXT, MD) to ground the AI.</p>
              
              <div 
                className="border-2 border-dashed border-slate-300 rounded-lg p-6 flex flex-col items-center justify-center bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="w-6 h-6 text-slate-400 mb-2" />
                <span className="text-sm text-slate-600 font-medium">Click to upload files</span>
                <span className="text-xs text-slate-400 mt-1">or drag and drop</span>
                <input 
                  type="file" 
                  multiple 
                  className="hidden" 
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".pdf,.docx,.pptx,.xlsx,.txt,.md"
                />
              </div>

              {selectedFiles.length > 0 && (
                <div className="mt-3 space-y-2">
                  {selectedFiles.map((file, idx) => (
                    <div key={idx} className="flex items-center justify-between bg-white border border-slate-200 p-2 rounded-lg">
                      <div className="flex items-center gap-2 overflow-hidden">
                        <FileText className="w-4 h-4 text-indigo-500 shrink-0" />
                        <span className="text-sm text-slate-700 truncate">{file.name}</span>
                        <span className="text-xs text-slate-400 shrink-0">({(file.size / 1024).toFixed(1)} KB)</span>
                      </div>
                      <button 
                        type="button" 
                        onClick={() => removeFile(idx)}
                        className="text-slate-400 hover:text-red-500 transition-colors p-1"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setIsCreating(false);
                  setSelectedFiles([]);
                  setNewProjectName('');
                  setNewProjectDesc('');
                }}
                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newProjectName || isProcessing}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isProcessing ? 'Processing Files...' : 'Create Project'}
              </button>
            </div>
          </form>
        </motion.div>
      )}

      {renderCreationWizard()}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.map((project) => {
          const activePlan = project.planVersions.find(v => v.plan.id === project.activePlanId)?.plan;
          const currentSprint = activePlan?.sprints[0]?.name || 'Not Started';
          const riskCount = project.risks?.filter(r => r.status === 'Open').length || 0;
          const riskLevel = riskCount > 3 ? 'Critical' : riskCount > 1 ? 'High' : riskCount > 0 ? 'Medium' : 'Low';

          return (
            <motion.div
              key={project.id}
              whileHover={{ y: -4 }}
              onClick={() => navigate(`/project/${project.id}`)}
              className="bg-white rounded-2xl shadow-sm border border-slate-200 cursor-pointer hover:shadow-xl hover:border-indigo-200 transition-all group flex flex-col overflow-hidden"
            >
              <div className="p-6 flex-1">
                <div className="flex justify-between items-start mb-6">
                  <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                    <Folder className="w-6 h-6" />
                  </div>
                  <div className="flex flex-col items-end">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Last Updated</div>
                    <div className="text-xs font-medium text-slate-600">{new Date(project.kbLastUpdated || project.createdAt).toLocaleDateString()}</div>
                  </div>
                </div>
                
                <h3 className="text-xl font-bold text-slate-900 font-display mb-2 group-hover:text-indigo-600 transition-colors">{project.name}</h3>
                <p className="text-sm text-slate-500 line-clamp-2 mb-6 h-10">
                  {project.description || 'No description provided.'}
                </p>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">KB Status</div>
                    <div className="flex items-center gap-1.5">
                      <Database className="w-3 h-3 text-indigo-500" />
                      <span className="text-xs font-semibold text-slate-700">{project.knowledgeBase.length} Files</span>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Current Sprint</div>
                    <div className="flex items-center gap-1.5">
                      <Zap className="w-3 h-3 text-amber-500" />
                      <span className="text-xs font-semibold text-slate-700 truncate">{currentSprint}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${
                    riskLevel === 'Critical' ? 'bg-red-500 animate-pulse' :
                    riskLevel === 'High' ? 'bg-orange-500' :
                    riskLevel === 'Medium' ? 'bg-yellow-500' :
                    'bg-emerald-500'
                  }`} />
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Risk: {riskLevel}</span>
                </div>
                <div className="flex items-center gap-1 text-indigo-600 font-bold text-xs group-hover:translate-x-1 transition-transform">
                  Open Workspace <ArrowRight className="w-3 h-3" />
                </div>
              </div>
            </motion.div>
          );
        })}

        {projects.length === 0 && !isCreating && (
          <div className="col-span-full flex flex-col items-center justify-center py-32 bg-white rounded-3xl border border-dashed border-slate-200">
            <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mb-6">
              <Folder className="w-10 h-10 text-indigo-400" />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 font-display mb-2">No active projects</h3>
            <p className="text-slate-500 mb-8 text-center max-w-sm">
              Initialize your first operational workspace to start managing your product lifecycle with AI.
            </p>
            <Button
              onClick={() => setIsCreating(true)}
              className="px-8 py-6 text-lg"
            >
              Initialize Project
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
