import fs from 'node:fs';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import type { SpecProject, SpecStep, SpecTestCase, SpecAction } from './types';

const SPEC_ACTIONS: SpecAction[] = [
  'navigate',
  'click',
  'fill',
  'press',
  'assertVisible',
  'assertHidden',
  'assertText',
  'assertUrl',
  'waitForSelector',
];

function assertString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Expected non-empty string for ${field}`);
  }
  return value;
}

function parseStep(raw: unknown, index: number): SpecStep {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(`Step ${index}: expected an object`);
  }
  const obj = raw as Record<string, unknown>;
  const action = assertString(obj.action, `step ${index}.action`) as SpecAction;
  if (!SPEC_ACTIONS.includes(action)) {
    throw new Error(`Step ${index}: unsupported action "${action}"`);
  }
  const step: SpecStep = { action };
  if (obj.url !== undefined) step.url = assertString(obj.url, `step ${index}.url`);
  if (obj.path !== undefined) step.path = assertString(obj.path, `step ${index}.path`);
  if (obj.locator !== undefined) step.locator = assertString(obj.locator, `step ${index}.locator`);
  if (obj.value !== undefined) step.value = assertString(obj.value, `step ${index}.value`);
  if (obj.text !== undefined) step.text = assertString(obj.text, `step ${index}.text`);
  if (obj.key !== undefined) step.key = assertString(obj.key, `step ${index}.key`);
  if (obj.pattern !== undefined) step.pattern = assertString(obj.pattern, `step ${index}.pattern`);
  if (obj.timeoutMs !== undefined) {
    if (typeof obj.timeoutMs !== 'number' || obj.timeoutMs < 0) {
      throw new Error(`Step ${index}: timeoutMs must be a non-negative number`);
    }
    step.timeoutMs = obj.timeoutMs;
  }
  return step;
}

export function parseProjectYaml(content: string, rootDir: string): SpecProject {
  const doc = parseYaml(content) as Record<string, unknown>;
  if (!doc || typeof doc !== 'object') {
    throw new Error('Invalid project.yaml');
  }
  const id = assertString(doc.id, 'id');
  const name = typeof doc.name === 'string' ? doc.name : id;
  const baseUrl = assertString(doc.baseUrl ?? doc.baseURL, 'baseUrl');
  return { id, name, baseUrl, rootDir };
}

export function parseTestCaseYaml(
  content: string,
  filePath: string,
  projectId: string,
  defaultBaseUrl: string,
  suiteFromPath: string,
): SpecTestCase {
  const doc = parseYaml(content) as Record<string, unknown>;
  if (!doc || typeof doc !== 'object') {
    throw new Error(`Invalid test case file: ${filePath}`);
  }
  const id = assertString(doc.id, 'id');
  const name = typeof doc.name === 'string' ? doc.name : id;
  const suite =
    typeof doc.suite === 'string' && doc.suite.trim() !== '' ? doc.suite : suiteFromPath;
  const tags = Array.isArray(doc.tags)
    ? doc.tags.filter((t): t is string => typeof t === 'string')
    : [];
  const baseUrl =
    typeof doc.baseUrl === 'string'
      ? doc.baseUrl
      : typeof doc.baseURL === 'string'
        ? doc.baseURL
        : undefined;
  if (!Array.isArray(doc.steps) || doc.steps.length === 0) {
    throw new Error(`${filePath}: steps must be a non-empty array`);
  }
  const steps = doc.steps.map((s, i) => parseStep(s, i));
  return {
    id,
    name,
    suite,
    projectId,
    tags,
    baseUrl: baseUrl ?? defaultBaseUrl,
    steps,
    filePath,
  };
}

export function loadProject(projectDir: string): SpecProject {
  const projectFile = path.join(projectDir, 'project.yaml');
  if (!fs.existsSync(projectFile)) {
    throw new Error(`Missing project.yaml in ${projectDir}`);
  }
  const content = fs.readFileSync(projectFile, 'utf8');
  const project = parseProjectYaml(content, path.resolve(projectDir));
  return project;
}

function listYamlFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listYamlFiles(full));
    } else if (entry.isFile() && /\.(ya?ml)$/i.test(entry.name) && entry.name !== 'project.yaml' && entry.name !== 'suite.yaml') {
      files.push(full);
    }
  }
  return files;
}

function demoStaticIndexUrl(project: SpecProject): string {
  const indexHtml = path.join(project.rootDir, 'static', 'index.html');
  return `file://${path.resolve(indexHtml)}`;
}

function hydrateDemoStaticCase(testCase: SpecTestCase, project: SpecProject): SpecTestCase {
  if (project.id !== 'demo-static') {
    return testCase;
  }
  const fileUrl = demoStaticIndexUrl(project);
  const replace = (s: string) => s.replaceAll('__DEMO_STATIC_INDEX__', fileUrl);
  return {
    ...testCase,
    baseUrl: testCase.baseUrl ? replace(testCase.baseUrl) : fileUrl,
    steps: testCase.steps.map((step) => ({
      ...step,
      url: step.url ? replace(step.url) : step.url,
      path: step.path ? replace(step.path) : step.path,
      pattern: step.pattern ? replace(step.pattern) : step.pattern,
      value: step.value ? replace(step.value) : step.value,
      text: step.text ? replace(step.text) : step.text,
      locator: step.locator ? replace(step.locator) : step.locator,
    })),
  };
}

export function loadAllTestCases(project: SpecProject): SpecTestCase[] {
  const suitesDir = path.join(project.rootDir, 'suites');
  if (!fs.existsSync(suitesDir)) {
    return [];
  }
  const files = listYamlFiles(suitesDir);
  const cases: SpecTestCase[] = [];
  for (const filePath of files) {
    const rel = path.relative(suitesDir, filePath);
    const suiteFromPath = rel.split(path.sep)[0] ?? 'default';
    const content = fs.readFileSync(filePath, 'utf8');
    const parsed = parseTestCaseYaml(
      content,
      filePath,
      project.id,
      project.baseUrl,
      suiteFromPath,
    );
    cases.push(hydrateDemoStaticCase(parsed, project));
  }
  return cases.sort((a, b) => a.id.localeCompare(b.id));
}

export function findTestCase(
  projectsRoot: string,
  projectId: string,
  caseId: string,
): SpecTestCase {
  const project = loadProject(path.join(projectsRoot, projectId));
  const all = loadAllTestCases(project);
  const found = all.find((c) => c.id === caseId);
  if (!found) {
    throw new Error(`Test case "${caseId}" not found in project "${projectId}"`);
  }
  return found;
}

export { parseStep };

export function listProjects(projectsRoot: string): SpecProject[] {
  if (!fs.existsSync(projectsRoot)) {
    return [];
  }
  const dirs = fs
    .readdirSync(projectsRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => path.join(projectsRoot, d.name));
  const projects: SpecProject[] = [];
  for (const dir of dirs) {
    const projectFile = path.join(dir, 'project.yaml');
    if (fs.existsSync(projectFile)) {
      projects.push(loadProject(dir));
    }
  }
  return projects.sort((a, b) => a.id.localeCompare(b.id));
}