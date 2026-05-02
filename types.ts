
export type ApplicationStatus = 'Interested' | 'Applied' | 'Interviewing' | 'Offered' | 'Rejected';

export interface ClippedJob {
  id: string;
  title: string;
  company: string;
  description: string;
  url: string;
  clippedAt: number;
}

export interface AlertSettings {
  emailEnabled: boolean;
  inAppEnabled: boolean;
  frequency: 'realtime' | 'daily' | 'weekly';
  minMatchScore: number;
  watchKeywords: string[];
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  timestamp: number;
  read: boolean;
  jobId?: string;
}

export interface ATSAudit {
  score: number;
  criticalIssues: string[];
  passedChecks: string[];
  formattingRating: 'Poor' | 'Average' | 'Excellent';
  keywordDensity: number;
}

export interface JobOpportunity {
  id: string;
  title: string;
  company: string;
  location: string;
  description: string;
  url: string;
  matchScore: number;
  datePosted: string;
  postedAt: number;
  type: 'internship' | 'full-time' | 'contract';
  skills: string[];
  isApplied?: boolean;
  status?: ApplicationStatus;
}

export interface UserCV {
  name: string;
  email: string;
  skills: string[];
  experience: string;
  education: string;
  fullText?: string;
  atsAudit?: ATSAudit;
  preferences: {
    roles: string[];
    locations: string[];
    jobTypes: string[];
  };
  alerts?: AlertSettings;
}

export enum AppTab {
  DASHBOARD = 'dashboard',
  CV_PROFILE = 'cv_profile',
  SEARCH = 'search',
  ALERTS = 'alerts',
  SAVED = 'saved',
  TRACKING = 'tracking',
  CLIPS = 'clips'
}

export interface SearchResult {
  text: string;
  sources: Array<{
    title: string;
    uri: string;
  }>;
  domains?: string[];
}

export interface TailoredCV {
  originalContent: string;
  tailoredContent: string;
  explanation: string;
  atsOptimization: {
    addedKeywords: string[];
    formattingChanges: string[];
    readabilityScore: number;
  };
}
