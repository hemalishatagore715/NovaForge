export const SYSTEM_LIMITS = {
  maxCodeExecutionTimeMs: 5000,
  maxFileSizeBytes: 1024 * 1024 * 5, // 5MB
  maxFilesPerProject: 500
};

export const SUPPORTED_LANGUAGES = [
  { id: 63, name: 'JavaScript', extension: 'js' },
  { id: 93, name: 'TypeScript', extension: 'ts' },
  { id: 71, name: 'Python', extension: 'py' },
  { id: 50, name: 'C', extension: 'c' },
  { id: 54, name: 'C++', extension: 'cpp' },
  { id: 62, name: 'Java', extension: 'java' }
];

export const ANALYTICS_EVENTS = {
  PROJECT_CREATED: 'project_created',
  AI_REQUEST: 'ai_request',
  CODE_EXECUTION: 'code_execution',
  GIT_COMMIT: 'git_commit',
  DEPLOYMENT: 'deployment',
  ACTIVITY: 'activity'
};
