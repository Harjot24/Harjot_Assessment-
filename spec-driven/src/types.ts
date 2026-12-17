export type SpecAction =
  | 'navigate'
  | 'click'
  | 'fill'
  | 'press'
  | 'assertVisible'
  | 'assertHidden'
  | 'assertText'
  | 'assertUrl'
  | 'waitForSelector';

export interface SpecStep {
  action: SpecAction;
  url?: string;
  path?: string;
  locator?: string;
  value?: string;
  text?: string;
  key?: string;
  pattern?: string;
  timeoutMs?: number;
}

export interface SpecTestCase {
  id: string;
  name: string;
  suite: string;
  projectId: string;
  tags: string[];
  baseUrl?: string;
  steps: SpecStep[];
  /** Absolute path to the YAML file (set by loader). */
  filePath: string;
}

export interface SpecProject {
  id: string;
  name: string;
  baseUrl: string;
  rootDir: string;
}

export interface SpecSuiteMeta {
  id: string;
  name?: string;
  tags?: string[];
}

export type StepResult = {
  index: number;
  action: SpecAction;
  status: 'passed' | 'failed' | 'skipped';
  message?: string;
  durationMs: number;
};

export type RunResult = {
  runId: string;
  projectId: string;
  suiteId?: string;
  caseId: string;
  caseName: string;
  status: 'passed' | 'failed';
  startedAt: string;
  durationMs: number;
  steps: StepResult[];
  error?: string;
  artifacts: {
    screenshot?: string;
    trace?: string;
    video?: string;
  };
};