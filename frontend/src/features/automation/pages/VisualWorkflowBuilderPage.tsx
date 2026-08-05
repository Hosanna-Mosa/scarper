import React, { useEffect, useState } from 'react';
import { 
  Plus, Search, RefreshCw, CheckCircle2, AlertCircle, 
  Clock, ShieldCheck, Sparkles, Send, Users, 
  GitBranch, Zap, FileText, Bell, Copy, Trash2, Edit3, ChevronUp, ChevronDown, 
  Eye, Check, X, Layers, Activity, Terminal
} from 'lucide-react';
import { useWorkflowEngine, WorkflowDefinition, WorkflowExecution, WorkflowStep, WorkflowStepType } from '../../../hooks/useWorkflowEngine';
import { useToast } from '../../../components/Toast';
import apiClient from '../../../api/apiClient';
import { useEmailTemplates } from '../../../hooks/useEmailTemplates';

// Supported Step Card Definitions
const SUPPORTED_STEP_CARDS: { type: WorkflowStepType; label: string; icon: any; color: string; desc: string }[] = [
  { type: 'PARALLEL', label: 'Parallel Group', icon: Layers, color: 'text-violet-500 bg-violet-500/10 border-violet-500/20', desc: 'Execute Email Discovery and Website Audit simultaneously' },
  { type: 'EMAIL_DISCOVERY', label: 'Email Discovery', icon: Search, color: 'text-blue-500 bg-blue-500/10 border-blue-500/20', desc: 'Discover email address from business website' },
  { type: 'WEBSITE_AUDIT', label: 'Website Audit', icon: ShieldCheck, color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20', desc: 'Perform SSL, SEO, and performance website audit' },
  { type: 'AI_SCORE', label: 'AI Lead Score', icon: Sparkles, color: 'text-amber-500 bg-amber-500/10 border-amber-500/20', desc: 'Compute AI lead qualification score via Gemini' },
  { type: 'GENERATE_AI_EMAIL', label: 'Generate AI Email', icon: FileText, color: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20', desc: 'Generate personalized outreach email copy' },
  { type: 'CREATE_CAMPAIGN', label: 'Campaign Engine', icon: Users, color: 'text-purple-500 bg-purple-500/10 border-purple-500/20', desc: 'Add lead to automated outreach campaign' },
  { type: 'QUEUE_SMTP', label: 'SMTP Sending Queue', icon: Send, color: 'text-cyan-500 bg-cyan-500/10 border-cyan-500/20', desc: 'Enqueue draft for background SMTP delivery' },
  { type: 'WAIT', label: 'Wait / Delay', icon: Clock, color: 'text-gray-500 bg-gray-500/10 border-gray-500/20', desc: 'Pause workflow execution for specified time' },
  { type: 'CONDITION', label: 'Condition Rules', icon: GitBranch, color: 'text-orange-500 bg-orange-500/10 border-orange-500/20', desc: 'Branch workflow logic based on lead properties' },
  { type: 'NOTIFICATION', label: 'Alert Notification', icon: Bell, color: 'text-pink-500 bg-pink-500/10 border-pink-500/20', desc: 'Send alert notification to team' },
  { type: 'PUBLISH_EVENT', label: 'Publish Event', icon: Zap, color: 'text-yellow-500 bg-yellow-500/10 border-yellow-500/20', desc: 'Dispatch CRM event notification to n8n' },
  { type: 'LOG', label: 'Execution Log', icon: Terminal, color: 'text-teal-500 bg-teal-500/10 border-teal-500/20', desc: 'Log custom message into execution timeline' }
];

const VisualWorkflowBuilderPage: React.FC = () => {
  const { toast } = useToast();
  const { 
    getDefinitions, createDefinition, deleteDefinition, getExecutions, recoverExecution, loading 
  } = useWorkflowEngine();

  // Active Main Tab: 'list' | 'builder' | 'history'
  const [activeTab, setActiveTab] = useState<'list' | 'builder' | 'history'>('list');

  // Definitions & Search State
  const [definitions, setDefinitions] = useState<WorkflowDefinition[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterEvent, setFilterEvent] = useState('all');

  // Executions State
  const [executions, setExecutions] = useState<WorkflowExecution[]>([]);
  const [executionFilterStatus, setExecutionFilterStatus] = useState('all');
  const [selectedExecution, setSelectedExecution] = useState<WorkflowExecution | null>(null);

  // Builder State
  const [editingDefinitionId, setEditingDefinitionId] = useState<string | null>(null);
  const [workflowName, setWorkflowName] = useState('New Automated Pipeline');
  const [workflowDesc, setWorkflowDesc] = useState('Configurable multi-step automation workflow.');
  const [triggerEvent, setTriggerEvent] = useState('lead.created');
  const [isEnabled, setIsEnabled] = useState(true);
  const [builderSteps, setBuilderSteps] = useState<WorkflowStep[]>([
    { name: '1. Discover Website Email', stepType: 'EMAIL_DISCOVERY', enabled: true },
    { name: '2. Perform Website Audit', stepType: 'WEBSITE_AUDIT', enabled: true },
    { name: '3. Generate AI Lead Score', stepType: 'AI_SCORE', enabled: true },
    { name: '4. Generate AI Outreach Email', stepType: 'GENERATE_AI_EMAIL', enabled: true },
    { name: '5. Create & Add to Campaign', stepType: 'CREATE_CAMPAIGN', enabled: true },
    { name: '6. Enqueue for SMTP Sending', stepType: 'QUEUE_SMTP', enabled: true },
    { name: '7. Publish Completion Event', stepType: 'PUBLISH_EVENT', config: { eventName: 'pipeline.full.completed' }, enabled: true }
  ]);

  // Step Editing Modal
  const [stepModalIndex, setStepModalIndex] = useState<number | null>(null);
  const [stepModalName, setStepModalName] = useState('');
  const [stepModalConfig, setStepModalConfig] = useState<string>('{}');

  // Detail View Modal
  const [detailWorkflow, setDetailWorkflow] = useState<WorkflowDefinition | null>(null);

  const handleDeleteWorkflow = async (defId: string, defName: string) => {
    if (!window.confirm(`Are you sure you want to delete workflow "${defName}"?`)) return;
    try {
      await deleteDefinition(defId);
      toast(`Workflow "${defName}" deleted successfully.`, 'success', 'Workflow Deleted');
      refreshData();
      if (detailWorkflow?._id === defId) setDetailWorkflow(null);
      if (editingDefinitionId === defId) {
        setEditingDefinitionId(null);
        setActiveTab('list');
      }
    } catch (err: any) {
      toast(err.message || 'Failed to delete workflow', 'error', 'Delete Error');
    }
  };

  // Load Initial Data
  const refreshData = async () => {
    try {
      const [defs, execsData] = await Promise.all([
        getDefinitions(),
        getExecutions()
      ]);
      setDefinitions(defs);
      setExecutions(execsData.executions || []);
    } catch (err) {
      console.error('Failed to load workflow data', err);
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  // Dashboard Stats
  const totalWorkflows = definitions.length;
  const runningExecutions = executions.filter(e => e.status === 'running').length;
  const failedExecutions = executions.filter(e => e.status === 'failed').length;
  const completedExecutions = executions.filter(e => (e.status as string) === 'completed' || (e.status as string) === 'success').length;
  const successRate = executions.length > 0 ? Math.round((completedExecutions / executions.length) * 100) : 100;
  const todayExecutions = executions.filter(e => {
    const d = new Date(e.startedAt);
    const today = new Date();
    return d.toDateString() === today.toDateString();
  }).length;

  // Filtered Definitions
  const filteredDefinitions = definitions.filter(d => {
    const matchesSearch = d.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          d.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesEvent = filterEvent === 'all' || d.triggerEvent === filterEvent;
    return matchesSearch && matchesEvent;
  });

  // Filtered Executions
  const filteredExecutions = executions.filter(e => {
    return executionFilterStatus === 'all' || e.status === executionFilterStatus;
  });

  // Builder Actions
  const handleAddCardToSteps = (card: typeof SUPPORTED_STEP_CARDS[0]) => {
    const nextNum = builderSteps.length + 1;
    const newStep: WorkflowStep = {
      name: `${nextNum}. ${card.label}`,
      stepType: card.type,
      config: card.type === 'PUBLISH_EVENT' ? { eventName: 'workflow.step.completed' } : {},
      enabled: true
    };
    setBuilderSteps([...builderSteps, newStep]);
    toast(`Added step: ${card.label}`, 'success', 'Step Added');
  };

  const handleMoveStep = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= builderSteps.length) return;
    const updated = [...builderSteps];
    const temp = updated[index];
    updated[index] = updated[targetIdx];
    updated[targetIdx] = temp;
    setBuilderSteps(updated);
  };

  const handleDeleteStep = (index: number) => {
    const updated = builderSteps.filter((_, i) => i !== index);
    setBuilderSteps(updated);
  };

  const handleOpenStepConfig = (index: number) => {
    const s = builderSteps[index];
    setStepModalIndex(index);
    setStepModalName(s.name);
    setStepModalConfig(JSON.stringify(s.config || {}, null, 2));
  };

  const handleSaveStepConfig = () => {
    if (stepModalIndex === null) return;
    try {
      const parsedConfig = JSON.parse(stepModalConfig || '{}');
      const updated = [...builderSteps];
      updated[stepModalIndex] = {
        ...updated[stepModalIndex],
        name: stepModalName,
        config: parsedConfig
      };
      setBuilderSteps(updated);
      setStepModalIndex(null);
      toast('Step configuration updated.', 'success', 'Step Saved');
    } catch (e) {
      toast('Invalid JSON string in step config payload.', 'error', 'JSON Syntax Error');
    }
  };

  const handleSaveWorkflow = async () => {
    if (!workflowName.trim()) {
      toast('Workflow name is required.', 'error', 'Validation Error');
      return;
    }
    if (builderSteps.length === 0) {
      toast('Workflow must have at least one execution step.', 'error', 'Validation Error');
      return;
    }

    try {
      const payload: Partial<WorkflowDefinition> = {
        _id: editingDefinitionId || undefined,
        name: workflowName,
        description: workflowDesc,
        triggerEvent,
        enabled: isEnabled,
        steps: builderSteps
      };
      await createDefinition(payload);
      setEditingDefinitionId(null);
      toast('Workflow definition saved successfully.', 'success', 'Workflow Saved');
      refreshData();
      setActiveTab('list');
    } catch (err: any) {
      toast(err.message || 'Failed to save workflow', 'error', 'Save Error');
    }
  };

  const handleDuplicateWorkflow = (def: WorkflowDefinition) => {
    setEditingDefinitionId(null);
    setWorkflowName(`${def.name} (Copy)`);
    setWorkflowDesc(def.description);
    setTriggerEvent(def.triggerEvent);
    setIsEnabled(true);
    setBuilderSteps(def.steps.map(s => ({ ...s })));
    setActiveTab('builder');
    toast(`Duplicated workflow: ${def.name}`, 'info', 'Duplicated');
  };

  const handleToggleEnable = async (def: WorkflowDefinition) => {
    try {
      await createDefinition({
        _id: def._id,
        name: def.name,
        description: def.description,
        triggerEvent: def.triggerEvent,
        enabled: !def.enabled,
        steps: def.steps
      });
      toast(`Workflow ${def.enabled ? 'disabled' : 'enabled'}.`, 'success', 'Status Updated');
      refreshData();
    } catch (err: any) {
      toast('Failed to toggle workflow status.', 'error', 'Error');
    }
  };
  const { templates: availableTemplates, fetchTemplates } = useEmailTemplates();

  useEffect(() => {
    fetchTemplates();
  }, []);

  // Autonomous Prospecting Modal State
  const [autoModalOpen, setAutoModalOpen] = useState(false);
  const [autoKeyword, setAutoKeyword] = useState('Hotels');
  const [autoLocation, setAutoLocation] = useState('Rajahmundry');
  const [autoMaxResults, setAutoMaxResults] = useState(5);
  const [autoCampaign, setAutoCampaign] = useState('Website Audit Outreach');
  const [autoMinScore, setAutoMinScore] = useState(50);
  const [autoTemplateId, setAutoTemplateId] = useState('');
  const [autoSend, setAutoSend] = useState(true);
  const [autoLaunching, setAutoLaunching] = useState(false);

  const handleStartAutonomousProspecting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!autoKeyword.trim() || !autoLocation.trim()) {
      toast('Keyword and Location are required.', 'error', 'Validation Error');
      return;
    }
    setAutoLaunching(true);
    try {
      const res: any = await apiClient.post('/automation/workflows/autonomous-prospecting', {
        keyword: autoKeyword,
        location: autoLocation,
        maxResults: Number(autoMaxResults) || 5,
        campaignName: autoCampaign,
        autoSend,
        minAiScore: Number(autoMinScore) || 50,
        templateId: autoTemplateId || undefined
      });
      if (res.success) {
        toast('Autonomous Prospecting Workflow started! Redirecting to Dashboard...', 'success', 'Pipeline Launched');
        setAutoModalOpen(false);
        window.location.href = '/';
      }
    } catch (err: any) {
      toast(err.message || 'Failed to start autonomous workflow.', 'error', 'Error');
    } finally {
      setAutoLaunching(false);
    }
  };

  return (
    <div className="space-y-6 text-left animate-slide-in pb-12">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-card-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-primary animate-pulse" />
            <h2 className="text-xl font-bold font-brand tracking-tight">Intelligent Visual Workflow Builder</h2>
          </div>
          <p className="text-xs text-muted-foreground font-semibold mt-0.5">
            Orchestrate automated CRM lifecycle pipelines, AI scoring, website audits, and cold outreach sequences.
          </p>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto">
          <button
            onClick={() => setAutoModalOpen(true)}
            className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white text-xs font-extrabold rounded-xl transition-all shadow-md shadow-amber-500/20 cursor-pointer"
          >
            <Zap size={15} />
            Start Autonomous Prospecting
          </button>

          <button
            onClick={() => {
              setEditingDefinitionId(null);
              setWorkflowName('New Automated Pipeline');
              setWorkflowDesc('Configurable multi-step automation workflow.');
              setActiveTab('builder');
            }}
            className="px-3.5 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-primary/20 flex items-center gap-1.5 cursor-pointer"
          >
            <Plus size={15} />
            Create Workflow
          </button>

          <button
            onClick={refreshData}
            disabled={loading}
            className="px-3 py-2 bg-card border border-card-border hover:bg-muted text-xs font-bold rounded-xl transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            Sync
          </button>
        </div>
      </div>

      {/* AUTONOMOUS PROSPECTING QUICK-START MODAL */}
      {autoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-card border border-card-border rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-5 text-left">
            <div className="flex justify-between items-center border-b border-card-border pb-3">
              <div className="flex items-center gap-2">
                <Zap size={20} className="text-amber-500" />
                <h3 className="text-base font-bold font-brand">Autonomous Prospecting Workflow</h3>
              </div>
              <button 
                onClick={() => setAutoModalOpen(false)}
                className="p-1 text-muted-foreground hover:text-foreground rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Enter target parameters to trigger the end-to-end autonomous pipeline: <strong>Scrape → Deduplicate → Email Discovery → Website Audit → AI Score → AI Email → SMTP Delivery</strong>.
            </p>

            <form onSubmit={handleStartAutonomousProspecting} className="space-y-4 text-xs font-medium">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground">Search Keyword</label>
                  <input
                    type="text"
                    value={autoKeyword}
                    onChange={(e) => setAutoKeyword(e.target.value)}
                    placeholder="e.g. Hotels, Dentists"
                    className="w-full p-2.5 border border-card-border rounded-xl bg-background text-foreground focus:outline-none"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground">Location</label>
                  <input
                    type="text"
                    value={autoLocation}
                    onChange={(e) => setAutoLocation(e.target.value)}
                    placeholder="e.g. Rajahmundry"
                    className="w-full p-2.5 border border-card-border rounded-xl bg-background text-foreground focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground">Max Results</label>
                  <input
                    type="number"
                    value={autoMaxResults}
                    onChange={(e) => setAutoMaxResults(Number(e.target.value))}
                    min={5}
                    max={200}
                    className="w-full p-2.5 border border-card-border rounded-xl bg-background text-foreground focus:outline-none"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground">AI Score Threshold</label>
                  <input
                    type="number"
                    value={autoMinScore}
                    onChange={(e) => setAutoMinScore(Number(e.target.value))}
                    min={0}
                    max={100}
                    className="w-full p-2.5 border border-card-border rounded-xl bg-background text-foreground focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-muted-foreground">Select Outreach Template</label>
                <select
                  value={autoTemplateId}
                  onChange={(e) => setAutoTemplateId(e.target.value)}
                  className="w-full p-2.5 border border-card-border rounded-xl bg-background text-foreground focus:outline-none text-xs font-semibold"
                >
                  <option value="">✨ Live AI Generation (No Template)</option>
                  {(availableTemplates || []).map((t) => (
                    <option key={t._id} value={t._id}>
                      📋 {t.title} ({t.category})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-muted-foreground">Campaign Name</label>
                <input
                  type="text"
                  value={autoCampaign}
                  onChange={(e) => setAutoCampaign(e.target.value)}
                  placeholder="e.g. Website Audit Outreach"
                  className="w-full p-2.5 border border-card-border rounded-xl bg-background text-foreground focus:outline-none"
                  required
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="autoSendCheck"
                  checked={autoSend}
                  onChange={(e) => setAutoSend(e.target.checked)}
                  className="rounded border-card-border text-primary focus:ring-primary h-4 w-4"
                />
                <label htmlFor="autoSendCheck" className="text-xs font-semibold text-foreground cursor-pointer">
                  Auto-dispatch emails via SMTP once generated
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-card-border">
                <button
                  type="button"
                  onClick={() => setAutoModalOpen(false)}
                  className="px-4 py-2 border border-card-border hover:bg-muted text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={autoLaunching}
                  className="inline-flex items-center gap-1.5 px-5 py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer"
                >
                  {autoLaunching ? <RefreshCw size={13} className="animate-spin" /> : <Zap size={13} />}
                  START AUTOMATION
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Top Dashboard KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        <div className="bg-card border border-card-border p-4 rounded-2xl shadow-sm text-left">
          <div className="flex justify-between items-center text-muted-foreground mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider">Total Workflows</span>
            <Layers size={15} className="text-primary" />
          </div>
          <p className="text-xl font-bold font-brand text-foreground">{totalWorkflows}</p>
          <span className="text-[10px] text-muted-foreground font-semibold">Configured Pipelines</span>
        </div>

        <div className="bg-card border border-card-border p-4 rounded-2xl shadow-sm text-left">
          <div className="flex justify-between items-center text-muted-foreground mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider">Running</span>
            <Activity size={15} className="text-amber-500" />
          </div>
          <p className="text-xl font-bold font-brand text-amber-500">{runningExecutions}</p>
          <span className="text-[10px] text-muted-foreground font-semibold">Active Workers</span>
        </div>

        <div className="bg-card border border-card-border p-4 rounded-2xl shadow-sm text-left">
          <div className="flex justify-between items-center text-muted-foreground mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider">Failed</span>
            <AlertCircle size={15} className="text-status-lost" />
          </div>
          <p className="text-xl font-bold font-brand text-status-lost">{failedExecutions}</p>
          <span className="text-[10px] text-muted-foreground font-semibold">Step Exceptions</span>
        </div>

        <div className="bg-card border border-card-border p-4 rounded-2xl shadow-sm text-left">
          <div className="flex justify-between items-center text-muted-foreground mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider">Success Rate</span>
            <CheckCircle2 size={15} className="text-status-interested" />
          </div>
          <p className="text-xl font-bold font-brand text-status-interested">{successRate}%</p>
          <span className="text-[10px] text-muted-foreground font-semibold">Completion Ratio</span>
        </div>

        <div className="bg-card border border-card-border p-4 rounded-2xl shadow-sm text-left col-span-2 md:col-span-1">
          <div className="flex justify-between items-center text-muted-foreground mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider">Today Executions</span>
            <Clock size={15} className="text-indigo-500" />
          </div>
          <p className="text-xl font-bold font-brand text-foreground">{todayExecutions}</p>
          <span className="text-[10px] text-muted-foreground font-semibold">Executed Pipeline Runs</span>
        </div>
      </div>

      {/* Navigation Mode Tabs */}
      <div className="flex border-b border-card-border gap-6 text-xs font-bold font-brand">
        <button
          onClick={() => setActiveTab('list')}
          className={`pb-3 border-b-2 flex items-center gap-2 cursor-pointer transition-colors ${
            activeTab === 'list' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Layers size={14} />
          Workflow Pipelines ({definitions.length})
        </button>

        <button
          onClick={() => setActiveTab('builder')}
          className={`pb-3 border-b-2 flex items-center gap-2 cursor-pointer transition-colors ${
            activeTab === 'builder' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Sparkles size={14} />
          Visual Workflow Builder
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`pb-3 border-b-2 flex items-center gap-2 cursor-pointer transition-colors ${
            activeTab === 'history' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Clock size={14} />
          Execution History ({executions.length})
        </button>
      </div>

      {/* TAB 1: WORKFLOW PIPELINES LIST */}
      {activeTab === 'list' && (
        <div className="space-y-4">
          
          {/* Controls Bar */}
          <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 bg-card border border-card-border p-3 rounded-2xl shadow-sm">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search workflows by name or description..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-background border border-card-border rounded-xl text-xs font-semibold text-foreground focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase text-muted-foreground">Trigger:</span>
              <select
                value={filterEvent}
                onChange={(e) => setFilterEvent(e.target.value)}
                className="p-2 border border-card-border rounded-xl bg-background text-xs font-semibold text-foreground focus:outline-none"
              >
                <option value="all">All Events</option>
                <option value="lead.created">lead.created</option>
                <option value="lead.updated">lead.updated</option>
                <option value="website.audit.completed">website.audit.completed</option>
                <option value="ai.score.generated">ai.score.generated</option>
              </select>
            </div>
          </div>

          {/* Workflows Datatable Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredDefinitions.map((def) => (
              <div 
                key={def._id}
                className="bg-card border border-card-border p-5 rounded-2xl shadow-sm space-y-4 hover:border-primary/40 transition-all flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2">
                      <div className="p-2 bg-primary/10 rounded-xl text-primary">
                        <Layers size={16} />
                      </div>
                      <div>
                        <h3 className="font-bold text-foreground text-sm font-brand line-clamp-1">{def.name}</h3>
                        <span className="text-[10px] font-mono text-muted-foreground">Trigger: {def.triggerEvent}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleToggleEnable(def)}
                      className={`px-2 py-0.5 text-[9px] font-bold rounded-full border cursor-pointer ${
                        def.enabled ? 'bg-status-interested/10 text-status-interested border-status-interested/20' : 'bg-muted text-muted-foreground border-card-border'
                      }`}
                    >
                      {def.enabled ? 'ENABLED' : 'DISABLED'}
                    </button>
                  </div>

                  <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{def.description || 'No description provided.'}</p>

                  <div className="p-2.5 bg-muted/20 border border-card-border rounded-xl flex justify-between items-center text-[10px]">
                    <span className="font-bold text-muted-foreground">Steps Count:</span>
                    <strong className="text-foreground font-brand">{def.steps?.length || 0} Steps</strong>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-card-border text-xs font-bold gap-2">
                  <button
                    onClick={() => setDetailWorkflow(def)}
                    className="flex-1 py-2 px-2.5 bg-card border border-card-border hover:bg-muted text-foreground text-[11px] rounded-xl flex justify-center items-center gap-1 transition-all"
                  >
                    <Eye size={13} />
                    Details
                  </button>

                  <button
                    onClick={() => {
                      setEditingDefinitionId(def._id);
                      setWorkflowName(def.name);
                      setWorkflowDesc(def.description);
                      setTriggerEvent(def.triggerEvent);
                      setIsEnabled(def.enabled);
                      setBuilderSteps(def.steps || []);
                      setActiveTab('builder');
                    }}
                    className="flex-1 py-2 px-2.5 bg-primary/10 hover:bg-primary/20 text-primary text-[11px] rounded-xl flex justify-center items-center gap-1 transition-all"
                  >
                    <Edit3 size={13} />
                    Edit
                  </button>

                  <button
                    onClick={() => handleDuplicateWorkflow(def)}
                    className="p-2 bg-card border border-card-border hover:bg-muted text-muted-foreground hover:text-foreground rounded-xl transition-all"
                    title="Duplicate Workflow"
                  >
                    <Copy size={13} />
                  </button>

                  <button
                    onClick={() => handleDeleteWorkflow(def._id, def.name)}
                    className="p-2 bg-card border border-card-border hover:bg-status-lost/10 text-muted-foreground hover:text-status-lost rounded-xl transition-all"
                    title="Delete Workflow"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {filteredDefinitions.length === 0 && (
            <div className="p-12 text-center bg-card border border-card-border rounded-2xl space-y-3">
              <Layers size={32} className="mx-auto text-muted-foreground/50" />
              <p className="text-sm font-bold text-foreground font-brand">No Workflow Definitions Found</p>
              <p className="text-xs text-muted-foreground">Click "Create Workflow" to design a new automation pipeline.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: VISUAL WORKFLOW BUILDER */}
      {activeTab === 'builder' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Side (4 Cols): Card Palette of 11 Supported Cards */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-card border border-card-border p-4 rounded-2xl shadow-sm space-y-3 text-left">
              <h3 className="font-bold text-foreground text-sm font-brand flex items-center gap-2">
                <Plus size={15} className="text-primary" />
                Supported Step Cards Palette
              </h3>
              <p className="text-[11px] text-muted-foreground">Click any card below to append it into your workflow sequence.</p>

              <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
                {SUPPORTED_STEP_CARDS.map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.type}
                      onClick={() => handleAddCardToSteps(card)}
                      className="w-full p-3 border border-card-border hover:border-primary/50 bg-background/50 hover:bg-primary/5 rounded-xl transition-all flex items-start gap-3 text-left cursor-pointer group"
                    >
                      <div className={`p-2.5 rounded-xl border ${card.color} group-hover:scale-105 transition-transform`}>
                        <Icon size={16} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-foreground text-xs font-brand group-hover:text-primary transition-colors">{card.label}</span>
                          <Plus size={13} className="text-muted-foreground group-hover:text-primary" />
                        </div>
                        <p className="text-[10px] text-muted-foreground line-clamp-1 mt-0.5">{card.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Side (8 Cols): Visual Step Chain & Pipeline Designer */}
          <div className="lg:col-span-8 space-y-5">
            
            {/* Header Settings Card */}
            <div className="bg-card border border-card-border p-5 rounded-2xl shadow-sm space-y-4 text-xs">
              <div className="flex justify-between items-center border-b border-card-border pb-3">
                <h3 className="font-bold text-foreground text-sm font-brand flex items-center gap-2">
                  <Sparkles size={16} className="text-primary" />
                  Pipeline Settings
                </h3>
                <div className="flex items-center gap-2">
                  {editingDefinitionId && (
                    <button
                      type="button"
                      onClick={() => handleDeleteWorkflow(editingDefinitionId, workflowName)}
                      className="px-2.5 py-1 text-[10px] font-bold rounded-full border bg-status-lost/10 text-status-lost border-status-lost/20 hover:bg-status-lost/20 cursor-pointer flex items-center gap-1 transition-colors"
                      title="Delete this workflow"
                    >
                      <Trash2 size={11} />
                      DELETE
                    </button>
                  )}
                  <label className="text-[10px] font-bold uppercase text-muted-foreground">Status:</label>
                  <button
                    type="button"
                    onClick={() => setIsEnabled(!isEnabled)}
                    className={`px-3 py-1 text-[10px] font-bold rounded-full border cursor-pointer ${
                      isEnabled ? 'bg-status-interested/10 text-status-interested border-status-interested/20' : 'bg-muted text-muted-foreground border-card-border'
                    }`}
                  >
                    {isEnabled ? 'ENABLED' : 'DISABLED'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground block">Workflow Name</label>
                  <input
                    type="text"
                    value={workflowName}
                    onChange={(e) => setWorkflowName(e.target.value)}
                    className="w-full p-2.5 border border-card-border rounded-xl bg-background font-semibold text-foreground focus:outline-none"
                    placeholder="e.g. Full Lead Automation Pipeline"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground block">CRM Trigger Event</label>
                  <select
                    value={triggerEvent}
                    onChange={(e) => setTriggerEvent(e.target.value)}
                    className="w-full p-2.5 border border-card-border rounded-xl bg-background font-semibold text-foreground focus:outline-none"
                  >
                    <option value="lead.created">lead.created (Scraped Lead Imported)</option>
                    <option value="lead.updated">lead.updated (Lead Details Changed)</option>
                    <option value="website.audit.completed">website.audit.completed</option>
                    <option value="ai.score.generated">ai.score.generated</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-muted-foreground block">Description</label>
                <input
                  type="text"
                  value={workflowDesc}
                  onChange={(e) => setWorkflowDesc(e.target.value)}
                  className="w-full p-2 bg-background border border-card-border rounded-xl font-medium text-foreground focus:outline-none"
                  placeholder="Describe workflow purpose..."
                />
              </div>
            </div>

            {/* Visual Step Chain Sequence */}
            <div className="bg-card border border-card-border p-5 rounded-2xl shadow-sm space-y-4 text-xs">
              <div className="flex justify-between items-center pb-2 border-b border-card-border">
                <h3 className="font-bold text-foreground text-sm font-brand flex items-center gap-2">
                  <Layers size={16} className="text-primary" />
                  Sequence Step Order ({builderSteps.length} Steps)
                </h3>
                <span className="text-[10px] text-muted-foreground font-semibold">Sequential Execution Order</span>
              </div>

              <div className="space-y-3">
                {builderSteps.map((step, idx) => {
                  const cardMeta = SUPPORTED_STEP_CARDS.find(c => c.type === step.stepType) || SUPPORTED_STEP_CARDS[0];
                  const Icon = cardMeta.icon;

                  return (
                    <div key={idx} className="relative flex items-center gap-3">
                      {/* Step Number Badge */}
                      <div className="w-7 h-7 rounded-full bg-primary/10 border border-primary/20 font-bold font-brand text-primary text-xs flex items-center justify-center shrink-0">
                        {idx + 1}
                      </div>

                      {/* Step Card Box */}
                      <div className="flex-1 bg-background border border-card-border p-3.5 rounded-2xl shadow-sm flex justify-between items-center gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`p-2 rounded-xl border ${cardMeta.color}`}>
                            <Icon size={16} />
                          </div>
                          <div>
                            <p className="font-bold text-foreground text-xs font-brand line-clamp-1">{step.name}</p>
                            <span className="text-[9px] font-mono text-muted-foreground uppercase">{step.stepType}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenStepConfig(idx)}
                            className="p-1.5 bg-card border border-card-border hover:bg-muted text-muted-foreground hover:text-foreground rounded-lg transition-all"
                            title="Configure Step"
                          >
                            <Edit3 size={13} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleMoveStep(idx, 'up')}
                            disabled={idx === 0}
                            className="p-1.5 bg-card border border-card-border hover:bg-muted disabled:opacity-30 text-muted-foreground hover:text-foreground rounded-lg transition-all"
                          >
                            <ChevronUp size={13} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleMoveStep(idx, 'down')}
                            disabled={idx === builderSteps.length - 1}
                            className="p-1.5 bg-card border border-card-border hover:bg-muted disabled:opacity-30 text-muted-foreground hover:text-foreground rounded-lg transition-all"
                          >
                            <ChevronDown size={13} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteStep(idx)}
                            className="p-1.5 bg-card border border-card-border hover:bg-status-lost/10 text-muted-foreground hover:text-status-lost rounded-lg transition-all"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {builderSteps.length === 0 && (
                <div className="p-8 text-center border-2 border-dashed border-card-border rounded-2xl text-muted-foreground space-y-2">
                  <Plus size={24} className="mx-auto text-muted-foreground/40" />
                  <p className="text-xs font-semibold">No steps added to this pipeline yet.</p>
                  <p className="text-[10px]">Click any step card from the left palette to build your sequence.</p>
                </div>
              )}

              {/* Bottom Actions */}
              <div className="flex justify-end gap-3 pt-3 border-t border-card-border">
                <button
                  type="button"
                  onClick={() => setActiveTab('list')}
                  className="px-4 py-2 bg-card border border-card-border hover:bg-muted text-foreground text-xs font-bold rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveWorkflow}
                  className="px-5 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-primary/20 flex items-center gap-1.5 cursor-pointer"
                >
                  <Check size={14} />
                  Save Workflow Pipeline
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* TAB 3: EXECUTION HISTORY */}
      {activeTab === 'history' && (
        <div className="space-y-4 text-left">
          <div className="flex justify-between items-center bg-card border border-card-border p-3 rounded-2xl shadow-sm">
            <h3 className="font-bold text-foreground text-xs font-brand flex items-center gap-2">
              <Clock size={15} className="text-primary" />
              CRM Workflow Execution Log History
            </h3>

            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase text-muted-foreground">Filter Status:</span>
              <select
                value={executionFilterStatus}
                onChange={(e) => setExecutionFilterStatus(e.target.value)}
                className="p-1.5 border border-card-border rounded-xl bg-background text-xs font-semibold text-foreground focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="completed">completed</option>
                <option value="running">running</option>
                <option value="failed">failed</option>
              </select>
            </div>
          </div>

          <div className="bg-card border border-card-border rounded-2xl shadow-sm overflow-hidden text-xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-card-border bg-muted/40 text-[10px] font-bold uppercase text-muted-foreground">
                  <th className="p-3">Execution ID</th>
                  <th className="p-3">Workflow Name</th>
                  <th className="p-3">Lead</th>
                  <th className="p-3">Trigger Event</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Duration</th>
                  <th className="p-3">Started At</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-border">
                {filteredExecutions.map((exec) => (
                  <tr key={exec._id} className="hover:bg-muted/20 transition-colors">
                    <td className="p-3 font-mono font-bold text-primary text-[11px]">{exec.executionId}</td>
                    <td className="p-3 font-bold text-foreground">{exec.workflowName || 'Workflow'}</td>
                    <td className="p-3 font-semibold text-foreground">{exec.leadId?.businessName || exec.leadId || 'N/A'}</td>
                    <td className="p-3 font-mono text-[10px] text-muted-foreground">{exec.event}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full border ${
                        (exec.status as string) === 'completed' || (exec.status as string) === 'success' ? 'bg-status-interested/10 text-status-interested border-status-interested/20' :
                        exec.status === 'running' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                        'bg-status-lost/10 text-status-lost border-status-lost/20'
                      }`}>
                        {exec.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-3 font-mono font-semibold">{exec.durationMs} ms</td>
                    <td className="p-3 text-muted-foreground">{new Date(exec.startedAt).toLocaleString()}</td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => setSelectedExecution(exec)}
                        className="px-2.5 py-1 bg-card border border-card-border hover:bg-muted text-foreground text-[10px] font-bold rounded-lg transition-all"
                      >
                        Timeline
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredExecutions.length === 0 && (
              <div className="p-8 text-center text-muted-foreground space-y-2">
                <Clock size={24} className="mx-auto text-muted-foreground/40" />
                <p className="text-xs font-semibold">No workflow executions logged yet.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* STEP CONFIGURATION MODAL */}
      {stepModalIndex !== null && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-card-border rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4 text-left text-xs animate-scale-in">
            <div className="flex justify-between items-center border-b border-card-border pb-3">
              <h3 className="font-bold text-foreground text-sm font-brand flex items-center gap-2">
                <Edit3 size={15} className="text-primary" />
                Configure Step #{stepModalIndex + 1}
              </h3>
              <button onClick={() => setStepModalIndex(null)} className="text-muted-foreground hover:text-foreground">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground block">Step Name</label>
              <input
                type="text"
                value={stepModalName}
                onChange={(e) => setStepModalName(e.target.value)}
                className="w-full p-2.5 border border-card-border rounded-xl bg-background font-semibold text-foreground focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground block">Step Configuration Payload (JSON)</label>
              <textarea
                rows={6}
                value={stepModalConfig}
                onChange={(e) => setStepModalConfig(e.target.value)}
                className="w-full p-2.5 border border-card-border rounded-xl bg-background font-mono text-[11px] text-foreground focus:outline-none resize-y"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-card-border">
              <button
                onClick={() => setStepModalIndex(null)}
                className="px-3.5 py-1.5 border border-card-border hover:bg-muted rounded-xl font-bold"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveStepConfig}
                className="px-4 py-1.5 bg-primary text-white rounded-xl font-bold hover:bg-primary-hover shadow-sm"
              >
                Save Config
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EXECUTION TIMELINE MODAL */}
      {selectedExecution && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-card-border rounded-2xl p-6 max-w-2xl w-full shadow-2xl space-y-4 text-left text-xs max-h-[85vh] overflow-y-auto animate-scale-in">
            <div className="flex justify-between items-center border-b border-card-border pb-3">
              <div>
                <h3 className="font-bold text-foreground text-sm font-brand flex items-center gap-2">
                  <Activity size={16} className="text-primary" />
                  Execution Timeline: {selectedExecution.executionId}
                </h3>
                <p className="text-[10px] text-muted-foreground">Workflow: {selectedExecution.workflowName} &bull; Lead: {selectedExecution.leadId?.businessName || selectedExecution.leadId}</p>
              </div>
              <button onClick={() => setSelectedExecution(null)} className="text-muted-foreground hover:text-foreground">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3">
              {(selectedExecution.timeline || selectedExecution.executionTimeline || []).map((st, idx) => (
                <div key={idx} className="p-3 border border-card-border rounded-xl bg-background space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-foreground text-xs font-brand">{st.stepName} ({st.stepType})</span>
                    <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full border ${
                      st.status === 'completed' ? 'bg-status-interested/10 text-status-interested border-status-interested/20' : 'bg-status-lost/10 text-status-lost border-status-lost/20'
                    }`}>
                      {st.status.toUpperCase()} ({st.durationMs} ms)
                    </span>
                  </div>
                  {st.output && (
                    <pre className="p-2 bg-muted/40 rounded-lg text-[10px] font-mono text-foreground overflow-x-auto">
                      {JSON.stringify(st.output, null, 2)}
                    </pre>
                  )}
                  {st.error && (
                    <p className="p-2 bg-status-lost/10 border border-status-lost/20 text-status-lost rounded-lg text-[10px] font-bold">
                      Error: {st.error}
                    </p>
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-card-border">
              {selectedExecution.status === 'failed' ? (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await recoverExecution(selectedExecution.executionId, 'restart');
                      toast('Workflow execution recovery restarted.', 'success', 'Execution Restarted');
                      setSelectedExecution(null);
                      refreshData();
                    } catch (e: any) {
                      toast(e.message || 'Recovery failed', 'error', 'Error');
                    }
                  }}
                  className="px-3.5 py-2 bg-status-lost hover:bg-status-lost/90 text-white text-xs font-bold rounded-xl transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw size={13} />
                  Restart Execution
                </button>
              ) : <div />}

              <button
                onClick={() => setSelectedExecution(null)}
                className="px-4 py-2 bg-primary text-white font-bold rounded-xl text-xs"
              >
                Close Timeline
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DETAIL WORKFLOW MODAL */}
      {detailWorkflow && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-card-border rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4 text-left text-xs animate-scale-in">
            <div className="flex justify-between items-center border-b border-card-border pb-3">
              <h3 className="font-bold text-foreground text-sm font-brand">{detailWorkflow.name}</h3>
              <button onClick={() => setDetailWorkflow(null)} className="text-muted-foreground hover:text-foreground">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">{detailWorkflow.description}</p>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-2.5 bg-muted/20 border border-card-border rounded-xl">
                  <span className="text-[9px] font-bold text-muted-foreground uppercase block">Trigger Event</span>
                  <strong className="text-foreground font-mono">{detailWorkflow.triggerEvent}</strong>
                </div>
                <div className="p-2.5 bg-muted/20 border border-card-border rounded-xl">
                  <span className="text-[9px] font-bold text-muted-foreground uppercase block">Steps Count</span>
                  <strong className="text-foreground">{detailWorkflow.steps?.length || 0} Steps</strong>
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-card-border">
              <button
                onClick={() => handleDeleteWorkflow(detailWorkflow._id, detailWorkflow.name)}
                className="px-3.5 py-2 bg-status-lost/10 hover:bg-status-lost/20 text-status-lost font-bold rounded-xl flex items-center gap-1.5 transition-all text-xs"
              >
                <Trash2 size={13} />
                Delete Workflow
              </button>

              <button
                onClick={() => setDetailWorkflow(null)}
                className="px-4 py-2 bg-primary text-white font-bold rounded-xl text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default VisualWorkflowBuilderPage;
