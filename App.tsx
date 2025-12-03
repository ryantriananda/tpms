import React, { useState } from 'react';
import { 
  Plus, Layout, Settings, Users, ClipboardCheck, Code2, Activity, 
  BrainCircuit, CheckCircle2, XCircle, PlayCircle, Clock, Search, 
  ChevronRight, AlertTriangle, Lock, FileText, CheckSquare, Bug
} from 'lucide-react';
import { generateDOD, generateTestSuites, refineRequirement, generateTaskBreakdown, generateApiDocumentation } from './services/geminiService';
import { Task, TaskStatus, Role, User, DOD, TestSuite, TestCase, TaskBreakdownItem, TimeLog } from './types';
import { RoleBadge } from './components/RoleBadge';
import { StatusBadge } from './components/StatusBadge';

// --- MOCK DATA ---
const MOCK_USERS: User[] = [
  { id: 'u1', name: 'Alice Chen', role: Role.ANALYST, avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alice' },
  { id: 'u2', name: 'Bob Smith', role: Role.DEVELOPER, avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Bob' },
  { id: 'u3', name: 'Charlie Day', role: Role.QA, avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Charlie' },
  { id: 'u4', name: 'Diana Prince', role: Role.USER, avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Diana' },
];

const INITIAL_TASKS: Task[] = [
  {
    id: 't1',
    title: 'User Authentication System',
    description: '### User Story\nAs a user, I want to login so that I can access my dashboard.\n\n### Acceptance Criteria\n- Supports Email/Password\n- Returns JWT\n- Handles 401 errors',
    status: TaskStatus.DRAFT,
    priority: 'HIGH',
    dod: { isFinalized: false, sections: [] },
    breakdown: [],
    estimateHours: 0,
    timeLogs: [],
    testSuites: [],
    qaNotes: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
    assigneeId: 'u2',
    assigneeName: 'Bob Smith'
  }
];

// --- APP COMPONENT ---

function App() {
  const [activeUser, setActiveUser] = useState<User>(MOCK_USERS[0]);
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'DETAILS' | 'DEV' | 'QA'>('DETAILS');

  // --- HELPERS ---

  const updateTask = (taskId: string, updates: Partial<Task>) => {
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, ...updates, updatedAt: Date.now() } : t));
    if (selectedTask && selectedTask.id === taskId) {
      setSelectedTask(prev => prev ? { ...prev, ...updates } : null);
    }
  };

  const getColumns = () => {
    return [
      { id: 'col1', title: 'Analysis & Draft', statuses: [TaskStatus.DRAFT, TaskStatus.ANALYSIS, TaskStatus.DOD_FINALIZATION] },
      { id: 'col2', title: 'Ready for Dev', statuses: [TaskStatus.READY_FOR_DEV] },
      { id: 'col3', title: 'In Development', statuses: [TaskStatus.IN_DEVELOPMENT] },
      { id: 'col4', title: 'QA & Testing', statuses: [TaskStatus.READY_FOR_QA, TaskStatus.QA_TESTING] },
      { id: 'col5', title: 'Done', statuses: [TaskStatus.DONE] },
    ];
  };

  const canEditRequirement = activeUser.role === Role.ANALYST && 
    [TaskStatus.DRAFT, TaskStatus.ANALYSIS, TaskStatus.DOD_FINALIZATION].includes(selectedTask?.status!);
  
  const canEditDOD = activeUser.role === Role.ANALYST && !selectedTask?.dod.isFinalized;

  const canEditDev = activeUser.role === Role.DEVELOPER && 
    [TaskStatus.READY_FOR_DEV, TaskStatus.IN_DEVELOPMENT].includes(selectedTask?.status!);

  const canEditQA = activeUser.role === Role.QA && 
    [TaskStatus.READY_FOR_QA, TaskStatus.QA_TESTING].includes(selectedTask?.status!);

  // --- ACTIONS ---

  const handleCreateTask = () => {
    const newTask: Task = {
      id: `t${Date.now()}`,
      title: 'New Feature Request',
      description: 'Describe the feature here...',
      status: TaskStatus.DRAFT,
      priority: 'MEDIUM',
      dod: { isFinalized: false, sections: [] },
      breakdown: [],
      estimateHours: 0,
      timeLogs: [],
      testSuites: [],
      qaNotes: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setTasks([...tasks, newTask]);
    setSelectedTask(newTask);
    setActiveTab('DETAILS');
  };

  const handleRefineRequirements = async () => {
    if (!selectedTask) return;
    setIsAiLoading(true);
    const refined = await refineRequirement(selectedTask.description);
    updateTask(selectedTask.id, { description: refined, status: TaskStatus.ANALYSIS });
    setIsAiLoading(false);
  };

  const handleGenerateDOD = async () => {
    if (!selectedTask) return;
    setIsAiLoading(true);
    const dod = await generateDOD(selectedTask.description);
    updateTask(selectedTask.id, { dod, status: TaskStatus.DOD_FINALIZATION });
    setIsAiLoading(false);
  };

  const handleFinalizeDOD = async () => {
    if (!selectedTask) return;
    setIsAiLoading(true);
    
    // 1. Lock DOD
    const updatedDOD = { ...selectedTask.dod, isFinalized: true };
    
    // 2. Generate Test Suites Automatically
    const testSuites = await generateTestSuites(selectedTask.description, updatedDOD);

    // 3. Generate API Documentation
    const apiDocs = await generateApiDocumentation(selectedTask.description, updatedDOD);
    
    updateTask(selectedTask.id, { 
      dod: updatedDOD, 
      testSuites,
      apiDocs: apiDocs === 'N/A' ? undefined : apiDocs,
      status: TaskStatus.READY_FOR_DEV 
    });
    setIsAiLoading(false);
  };

  const handleGenerateBreakdown = async () => {
    if (!selectedTask) return;
    setIsAiLoading(true);
    const breakdown = await generateTaskBreakdown(selectedTask.description, selectedTask.dod);
    updateTask(selectedTask.id, { breakdown });
    setIsAiLoading(false);
  };

  const handleStartDev = () => {
    if (!selectedTask) return;
    updateTask(selectedTask.id, { status: TaskStatus.IN_DEVELOPMENT, assigneeId: activeUser.id, assigneeName: activeUser.name });
  };

  const handleSubmitToQA = () => {
    if (!selectedTask) return;
    updateTask(selectedTask.id, { status: TaskStatus.READY_FOR_QA });
  };

  const handleStartQA = () => {
     if (!selectedTask) return;
     updateTask(selectedTask.id, { status: TaskStatus.QA_TESTING });
  };

  const handleQADecision = (decision: 'PASS' | 'FAIL') => {
    if (!selectedTask) return;
    if (decision === 'PASS') {
      updateTask(selectedTask.id, { status: TaskStatus.DONE });
    } else {
      updateTask(selectedTask.id, { status: TaskStatus.IN_DEVELOPMENT });
      alert("Task returned to Development due to failed tests.");
    }
  };

  // --- RENDERERS ---

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 overflow-hidden font-sans">
      
      {/* SIDEBAR */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col flex-shrink-0">
        <div className="p-6 border-b border-slate-700">
          <h1 className="text-xl font-bold flex items-center gap-2">
            <BrainCircuit className="w-6 h-6 text-indigo-400" />
            FlowState AI
          </h1>
          <p className="text-xs text-slate-400 mt-1">Lifecycle Manager</p>
        </div>

        <div className="p-4">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Active User Role</div>
          <div className="space-y-2">
            {MOCK_USERS.map(user => (
              <button 
                key={user.id}
                onClick={() => setActiveUser(user)}
                className={`w-full flex items-center gap-3 p-2 rounded-lg transition-colors ${activeUser.id === user.id ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800 text-slate-300'}`}
              >
                <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-full border border-slate-600" />
                <div className="text-left">
                  <div className="text-sm font-medium">{user.name}</div>
                  <div className="text-[10px] opacity-80">{user.role}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          <button className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md bg-slate-800 text-white">
            <Layout className="w-4 h-4" /> Board
          </button>
          <button className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md text-slate-400 hover:bg-slate-800 hover:text-white">
            <Users className="w-4 h-4" /> Team
          </button>
          <button className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md text-slate-400 hover:bg-slate-800 hover:text-white">
            <Settings className="w-4 h-4" /> Settings
          </button>
        </nav>

        {activeUser.role === Role.ANALYST && (
          <div className="p-4 border-t border-slate-700">
            <button 
              onClick={handleCreateTask}
              className="w-full flex items-center justify-center gap-2 bg-indigo-500 hover:bg-indigo-600 text-white p-3 rounded-lg font-medium transition-colors shadow-lg shadow-indigo-500/20"
            >
              <Plus className="w-4 h-4" /> New Requirement
            </button>
          </div>
        )}
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* HEADER */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 flex-shrink-0">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-semibold text-slate-800">Project Board</h2>
            <div className="h-6 w-px bg-slate-200"></div>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <span className="flex items-center gap-1"><CheckCircle2 className="w-4 h-4 text-green-500"/> {tasks.filter(t => t.status === TaskStatus.DONE).length} Done</span>
              <span className="flex items-center gap-1 ml-3"><Activity className="w-4 h-4 text-blue-500"/> {tasks.filter(t => t.status === TaskStatus.IN_DEVELOPMENT).length} In Dev</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="text" placeholder="Search tasks..." className="pl-9 pr-4 py-2 bg-slate-100 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-64" />
            </div>
          </div>
        </header>

        {/* KANBAN BOARD */}
        <div className="flex-1 overflow-x-auto overflow-y-hidden p-6 bg-slate-50">
          <div className="flex gap-6 h-full min-w-max">
            {getColumns().map(col => (
              <div key={col.id} className="w-80 flex flex-col h-full bg-slate-100/50 rounded-xl border border-slate-200/60 backdrop-blur-sm">
                <div className="p-4 font-semibold text-slate-700 flex justify-between items-center bg-white/50 rounded-t-xl border-b border-slate-100">
                  {col.title}
                  <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full text-xs">
                    {tasks.filter(t => col.statuses.includes(t.status)).length}
                  </span>
                </div>
                <div className="p-3 flex-1 overflow-y-auto space-y-3 custom-scrollbar">
                  {tasks.filter(t => col.statuses.includes(t.status)).map(task => (
                    <div 
                      key={task.id}
                      onClick={() => { setSelectedTask(task); setActiveTab('DETAILS'); }}
                      className="bg-white p-4 rounded-lg shadow-sm border border-slate-200 hover:shadow-md hover:border-indigo-200 transition-all cursor-pointer group"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <StatusBadge status={task.status} />
                        {task.priority === 'HIGH' && <AlertTriangle className="w-4 h-4 text-amber-500" />}
                      </div>
                      <h3 className="font-medium text-slate-800 mb-2 group-hover:text-indigo-600 line-clamp-2">{task.title}</h3>
                      <div className="flex items-center justify-between mt-3 text-xs text-slate-500">
                        <div className="flex items-center gap-1">
                          {task.assigneeName ? (
                            <span className="bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded">{task.assigneeName.split(' ')[0]}</span>
                          ) : (
                            <span className="italic">Unassigned</span>
                          )}
                        </div>
                        {task.testSuites.length > 0 && (
                           <div className="flex items-center gap-1 text-emerald-600" title="Tests Generated">
                             <CheckSquare className="w-3 h-3" />
                             {task.testSuites.reduce((acc, ts) => acc + ts.cases.length, 0)}
                           </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* TASK MODAL */}
      {selectedTask && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex justify-end">
          <div className="w-[800px] bg-white h-full shadow-2xl flex flex-col animate-slide-in">
            
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-200 flex justify-between items-start bg-slate-50">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-3">
                  <StatusBadge status={selectedTask.status} />
                  <span className="text-slate-300">|</span>
                  <span className="text-xs font-mono text-slate-500">ID: {selectedTask.id}</span>
                </div>
                <input 
                  type="text" 
                  value={selectedTask.title}
                  disabled={!canEditRequirement}
                  onChange={(e) => updateTask(selectedTask.id, { title: e.target.value })}
                  className="text-2xl font-bold bg-transparent border-none focus:ring-0 p-0 w-full text-slate-800 placeholder-slate-400"
                />
              </div>
              <button onClick={() => setSelectedTask(null)} className="text-slate-400 hover:text-slate-600 p-2">
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="flex border-b border-slate-200 px-6 bg-white sticky top-0 z-10">
              <button 
                onClick={() => setActiveTab('DETAILS')}
                className={`py-4 px-4 text-sm font-medium border-b-2 transition-colors ${activeTab === 'DETAILS' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
              >
                <div className="flex items-center gap-2"><FileText className="w-4 h-4"/> Overview & Specs</div>
              </button>
              <button 
                onClick={() => setActiveTab('DEV')}
                className={`py-4 px-4 text-sm font-medium border-b-2 transition-colors ${activeTab === 'DEV' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
              >
                <div className="flex items-center gap-2"><Code2 className="w-4 h-4"/> Development</div>
              </button>
              <button 
                onClick={() => setActiveTab('QA')}
                className={`py-4 px-4 text-sm font-medium border-b-2 transition-colors ${activeTab === 'QA' ? 'border-emerald-600 text-emerald-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
              >
                <div className="flex items-center gap-2"><ClipboardCheck className="w-4 h-4"/> QA & Testing</div>
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-8 custom-scrollbar bg-white">
              
              {/* --- TAB: DETAILS (Reqs + DOD) --- */}
              {activeTab === 'DETAILS' && (
                <div className="space-y-8">
                  <section>
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-lg font-semibold text-slate-800">Requirements</h3>
                      {canEditRequirement && (
                        <button 
                          onClick={handleRefineRequirements}
                          disabled={isAiLoading}
                          className="text-xs bg-indigo-50 text-indigo-600 px-3 py-1.5 rounded-full flex items-center gap-1 hover:bg-indigo-100 transition-colors"
                        >
                          <BrainCircuit className="w-3 h-3" /> AI Refine
                        </button>
                      )}
                    </div>
                    {canEditRequirement ? (
                      <textarea 
                        className="w-full h-48 p-4 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        value={selectedTask.description}
                        onChange={(e) => updateTask(selectedTask.id, { description: e.target.value })}
                        placeholder="Enter user story and requirements..."
                      />
                    ) : (
                      <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-sm whitespace-pre-wrap text-slate-700">
                        {selectedTask.description}
                      </div>
                    )}
                  </section>

                  <section>
                    <div className="flex justify-between items-center mb-4">
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-semibold text-slate-800">Definition of Done (DOD)</h3>
                        {selectedTask.dod.isFinalized && <Lock className="w-4 h-4 text-amber-500" />}
                      </div>
                      
                      {canEditDOD && !selectedTask.dod.isFinalized && selectedTask.dod.sections.length === 0 && (
                        <button 
                          onClick={handleGenerateDOD}
                          disabled={isAiLoading}
                          className="text-xs bg-purple-50 text-purple-600 px-3 py-1.5 rounded-full flex items-center gap-1 hover:bg-purple-100 transition-colors"
                        >
                          <BrainCircuit className="w-3 h-3" /> Generate DOD
                        </button>
                      )}
                    </div>

                    <div className="space-y-4">
                      {selectedTask.dod.sections.length > 0 ? (
                         selectedTask.dod.sections.map(section => (
                          <div key={section.id} className="border border-slate-200 rounded-lg overflow-hidden">
                            <div className="bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700 border-b border-slate-200">
                              {section.category}
                            </div>
                            <ul className="p-4 space-y-2">
                              {section.items.map((item, idx) => (
                                <li key={idx} className="flex items-start gap-2 text-sm text-slate-600">
                                  <div className="mt-1 w-1.5 h-1.5 rounded-full bg-slate-400 flex-shrink-0" />
                                  {item}
                                </li>
                              ))}
                            </ul>
                          </div>
                         ))
                      ) : (
                        <div className="text-center py-12 bg-slate-50 rounded-lg border border-dashed border-slate-300 text-slate-500">
                          No DOD generated yet.
                        </div>
                      )}
                    </div>

                    {canEditDOD && selectedTask.dod.sections.length > 0 && (
                      <div className="mt-6 flex justify-end">
                        <button 
                          onClick={handleFinalizeDOD}
                          disabled={isAiLoading}
                          className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-indigo-700 flex items-center gap-2 shadow-lg shadow-indigo-500/30"
                        >
                           {isAiLoading ? 'Processing...' : 'Finalize DOD & Generate Tests'}
                           {!isAiLoading && <CheckCircle2 className="w-4 h-4" />}
                        </button>
                      </div>
                    )}
                  </section>

                  {selectedTask.apiDocs && selectedTask.apiDocs !== 'N/A' && (
                    <section className="mt-8 pt-8 border-t border-slate-200">
                      <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                        <Code2 className="w-5 h-5 text-pink-500" />
                        API Documentation
                      </h3>
                      <div className="bg-slate-900 text-slate-300 p-6 rounded-lg overflow-x-auto border border-slate-700 shadow-inner">
                        <pre className="whitespace-pre-wrap font-mono text-sm leading-relaxed">
                          {selectedTask.apiDocs}
                        </pre>
                      </div>
                    </section>
                  )}
                </div>
              )}

              {/* --- TAB: DEVELOPMENT --- */}
              {activeTab === 'DEV' && (
                <div className="space-y-8">
                  <div className="bg-blue-50 border border-blue-100 p-4 rounded-lg flex justify-between items-center">
                    <div>
                      <h4 className="font-semibold text-blue-900">Developer Zone</h4>
                      <p className="text-xs text-blue-700">Track implementation details and progress.</p>
                    </div>
                    {canEditDev && selectedTask.status === TaskStatus.READY_FOR_DEV && (
                       <button 
                        onClick={handleStartDev}
                        className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700"
                       >
                         Start Development
                       </button>
                    )}
                  </div>

                  <section>
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="font-semibold text-slate-800">Task Breakdown</h3>
                      {canEditDev && selectedTask.breakdown.length === 0 && (
                        <button 
                          onClick={handleGenerateBreakdown}
                          disabled={isAiLoading}
                          className="text-xs bg-blue-50 text-blue-600 px-3 py-1.5 rounded-full flex items-center gap-1 hover:bg-blue-100"
                        >
                          <BrainCircuit className="w-3 h-3" /> AI Suggest
                        </button>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                       {selectedTask.breakdown.map(item => (
                         <label key={item.id} className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer group transition-colors">
                           <input 
                              type="checkbox" 
                              checked={item.isDone}
                              disabled={!canEditDev}
                              onChange={() => {
                                const newBreakdown = selectedTask.breakdown.map(b => b.id === item.id ? { ...b, isDone: !b.isDone } : b);
                                updateTask(selectedTask.id, { breakdown: newBreakdown });
                              }}
                              className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500 border-gray-300"
                            />
                            <span className={`${item.isDone ? 'text-slate-400 line-through' : 'text-slate-700'} flex-1`}>{item.title}</span>
                         </label>
                       ))}
                       {selectedTask.breakdown.length === 0 && <div className="text-sm text-slate-400 italic">No breakdown items added.</div>}
                    </div>
                  </section>

                  <section>
                    <h3 className="font-semibold text-slate-800 mb-4">Time Logs</h3>
                    <div className="space-y-3">
                       {selectedTask.timeLogs.map(log => (
                         <div key={log.id} className="flex justify-between text-sm p-3 bg-slate-50 rounded border border-slate-100">
                           <span className="font-medium text-slate-700">{log.userName}</span>
                           <span className="text-slate-500">{log.description}</span>
                           <span className="font-mono text-slate-600">{log.hours}h</span>
                         </div>
                       ))}
                    </div>
                    {canEditDev && (
                       <div className="mt-3 flex gap-2">
                         <input type="text" placeholder="Work description" className="flex-1 text-sm border border-slate-300 rounded px-3 py-2" id="logDesc"/>
                         <input type="number" placeholder="Hrs" className="w-20 text-sm border border-slate-300 rounded px-3 py-2" id="logHours"/>
                         <button 
                            className="bg-slate-800 text-white px-3 py-2 rounded text-sm hover:bg-slate-700"
                            onClick={() => {
                               const desc = (document.getElementById('logDesc') as HTMLInputElement).value;
                               const hours = (document.getElementById('logHours') as HTMLInputElement).value;
                               if(desc && hours) {
                                  const newLog: TimeLog = {
                                    id: Date.now().toString(),
                                    userId: activeUser.id,
                                    userName: activeUser.name,
                                    hours: parseFloat(hours),
                                    description: desc,
                                    timestamp: Date.now()
                                  };
                                  updateTask(selectedTask.id, { timeLogs: [...selectedTask.timeLogs, newLog] });
                                  (document.getElementById('logDesc') as HTMLInputElement).value = '';
                                  (document.getElementById('logHours') as HTMLInputElement).value = '';
                               }
                            }}
                         >
                           Add
                         </button>
                       </div>
                    )}
                  </section>

                  {canEditDev && selectedTask.status === TaskStatus.IN_DEVELOPMENT && (
                     <div className="pt-6 border-t border-slate-100 flex justify-end">
                        <button 
                          onClick={handleSubmitToQA}
                          className="bg-amber-500 text-white px-6 py-2 rounded-lg font-medium hover:bg-amber-600 shadow-lg shadow-amber-500/20"
                        >
                          Submit to QA
                        </button>
                     </div>
                  )}
                </div>
              )}

              {/* --- TAB: QA --- */}
              {activeTab === 'QA' && (
                <div className="space-y-8">
                  <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-lg flex justify-between items-center">
                    <div>
                      <h4 className="font-semibold text-emerald-900">Quality Assurance</h4>
                      <p className="text-xs text-emerald-700">Validate against generated test suites.</p>
                    </div>
                    {canEditQA && selectedTask.status === TaskStatus.READY_FOR_QA && (
                       <button 
                        onClick={handleStartQA}
                        className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-700"
                       >
                         Start Testing
                       </button>
                    )}
                  </div>

                  {selectedTask.testSuites.length === 0 ? (
                    <div className="text-center py-12 text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-300">
                      No test suites generated. Ensure DOD is finalized.
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {selectedTask.testSuites.map(suite => (
                        <div key={suite.id} className="border border-slate-200 rounded-lg overflow-hidden">
                           <div className="bg-slate-100 px-4 py-3 font-semibold text-slate-700 flex justify-between items-center">
                             {suite.name}
                             <span className="text-xs bg-white border border-slate-200 px-2 py-1 rounded-full text-slate-500">
                               {suite.cases.filter(c => c.status === 'PASS').length} / {suite.cases.length} PASS
                             </span>
                           </div>
                           <div className="divide-y divide-slate-100">
                             {suite.cases.map(tc => (
                               <div key={tc.id} className="p-4 hover:bg-slate-50 transition-colors">
                                 <div className="flex justify-between items-start mb-2">
                                   <div>
                                     <div className="text-sm font-medium text-slate-800 flex items-center gap-2">
                                       <span className="text-slate-400 font-mono text-xs">[{tc.id}]</span>
                                       {tc.title}
                                     </div>
                                     <div className="text-xs text-slate-500 mt-1">
                                       <span className="font-semibold">Expect:</span> {tc.expectedResult}
                                     </div>
                                   </div>
                                   
                                   <div className="flex items-center gap-2">
                                     {canEditQA ? (
                                       <>
                                         <button 
                                           onClick={() => {
                                              const newSuites = selectedTask.testSuites.map(s => 
                                                s.id === suite.id ? {
                                                  ...s,
                                                  cases: s.cases.map(c => c.id === tc.id ? { ...c, status: 'PASS' } as TestCase : c)
                                                } : s
                                              );
                                              updateTask(selectedTask.id, { testSuites: newSuites });
                                           }}
                                           className={`p-1.5 rounded ${tc.status === 'PASS' ? 'bg-green-100 text-green-700' : 'text-slate-300 hover:bg-slate-100'}`}
                                         >
                                           <CheckCircle2 className="w-5 h-5" />
                                         </button>
                                         <button 
                                           onClick={() => {
                                              const newSuites = selectedTask.testSuites.map(s => 
                                                s.id === suite.id ? {
                                                  ...s,
                                                  cases: s.cases.map(c => c.id === tc.id ? { ...c, status: 'FAIL' } as TestCase : c)
                                                } : s
                                              );
                                              updateTask(selectedTask.id, { testSuites: newSuites });
                                           }}
                                           className={`p-1.5 rounded ${tc.status === 'FAIL' ? 'bg-red-100 text-red-700' : 'text-slate-300 hover:bg-slate-100'}`}
                                         >
                                           <XCircle className="w-5 h-5" />
                                         </button>
                                       </>
                                     ) : (
                                       <span className={`text-xs font-bold px-2 py-1 rounded ${
                                         tc.status === 'PASS' ? 'bg-green-100 text-green-700' : 
                                         tc.status === 'FAIL' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-500'
                                       }`}>
                                         {tc.status}
                                       </span>
                                     )}
                                   </div>
                                 </div>
                               </div>
                             ))}
                           </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {canEditQA && selectedTask.status === TaskStatus.QA_TESTING && (
                    <div className="pt-6 border-t border-slate-100 flex gap-4 justify-end">
                       <button 
                        onClick={() => handleQADecision('FAIL')}
                        className="bg-white border border-red-200 text-red-600 px-6 py-2 rounded-lg font-medium hover:bg-red-50 flex items-center gap-2"
                       >
                         <Bug className="w-4 h-4"/> Report Bugs & Return
                       </button>
                       <button 
                        onClick={() => handleQADecision('PASS')}
                        className="bg-emerald-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-emerald-700 shadow-lg shadow-emerald-500/20"
                       >
                         All Tests Passed (Done)
                       </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* AI Loading Overlay in Modal */}
            {isAiLoading && (
              <div className="absolute inset-0 bg-white/80 backdrop-blur-[2px] z-50 flex items-center justify-center flex-col">
                <div className="animate-spin text-indigo-600 mb-3">
                  <BrainCircuit className="w-10 h-10" />
                </div>
                <div className="text-slate-600 font-medium animate-pulse">AI Agent Working...</div>
              </div>
            )}

          </div>
        </div>
      )}
    </div>
  );
}

export default App;