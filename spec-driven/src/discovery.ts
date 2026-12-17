import path from 'node:path';
import {
  findTestCase,
  listProjects,
  loadAllTestCases,
  loadProject,
} from './loader';
import type { SpecProject, SpecTestCase } from './types';

export function getProjectsRoot(repoRoot: string): string {
  return path.join(repoRoot, 'spec-projects');
}

export function discoverProjects(repoRoot: string): SpecProject[] {
  return listProjects(getProjectsRoot(repoRoot));
}

export function discoverSuites(
  repoRoot: string,
  projectId: string,
): { suiteId: string; caseCount: number }[] {
  const project = loadProject(path.join(getProjectsRoot(repoRoot), projectId));
  const cases = loadAllTestCases(project);
  const map = new Map<string, number>();
  for (const c of cases) {
    map.set(c.suite, (map.get(c.suite) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([suiteId, caseCount]) => ({ suiteId, caseCount }))
    .sort((a, b) => a.suiteId.localeCompare(b.suiteId));
}

export function discoverTestCases(
  repoRoot: string,
  projectId: string,
  suiteId?: string,
): SpecTestCase[] {
  const project = loadProject(path.join(getProjectsRoot(repoRoot), projectId));
  let cases = loadAllTestCases(project);
  if (suiteId) {
    cases = cases.filter((c) => c.suite === suiteId);
  }
  return cases;
}

export function resolveCase(
  repoRoot: string,
  projectId: string,
  caseId: string,
): SpecTestCase {
  return findTestCase(getProjectsRoot(repoRoot), projectId, caseId);
}