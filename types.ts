export enum Role {
  ANALYST = 'ANALYST',
  DEVELOPER = 'DEVELOPER',
  QA = 'QA',
  USER = 'USER',
}

export enum TaskStatus {
  DRAFT = 'DRAFT',
  ANALYSIS = 'ANALYSIS',
  DOD_FINALIZATION = 'DOD_FINALIZATION',
  READY_FOR_DEV = 'READY_FOR_DEV',
  IN_DEVELOPMENT = 'IN_DEVELOPMENT',
  READY_FOR_QA = 'READY_FOR_QA',
  QA_TESTING = 'QA_TESTING',
  DONE = 'DONE',
}

export interface DODSection {
  id: string;
  category: string;
  items: string[];
}

export interface DOD {
  isFinalized: boolean;
  sections: DODSection[];
}

export interface TestCase {
  id: string;
  title: string;
  precondition: string;
  steps: string[];
  expectedResult: string;
  status: 'PENDING' | 'PASS' | 'FAIL';
  actualResult?: string;
}

export interface TestSuite {
  id: string;
  name: string; // e.g., "Functional", "Security"
  cases: TestCase[];
}

export interface TimeLog {
  id: string;
  userId: string;
  userName: string;
  hours: number;
  description: string;
  timestamp: number;
}

export interface TaskBreakdownItem {
  id: string;
  title: string;
  isDone: boolean;
}

export interface Task {
  id: string;
  title: string;
  description: string; // The requirement / User Story
  status: TaskStatus;
  assigneeId?: string;
  assigneeName?: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  
  // Analyst Fields
  dod: DOD;
  
  // Generated Documentation
  apiDocs?: string;
  
  // Dev Fields
  breakdown: TaskBreakdownItem[];
  estimateHours: number;
  timeLogs: TimeLog[];
  
  // QA Fields
  testSuites: TestSuite[];
  qaNotes: string[];
  
  createdAt: number;
  updatedAt: number;
}

export interface User {
  id: string;
  name: string;
  role: Role;
  avatar: string;
}