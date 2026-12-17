#!/usr/bin/env node
import path from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import {
  discoverProjects,
  discoverSuites,
  discoverTestCases,
  resolveCase,
} from '../src/discovery';
import { loadProject, loadAllTestCases } from '../src/loader';
import { runCases, runTestCase } from '../src/runner';
import type { RunResult } from '../src/types';
import { getProjectsRoot } from '../src/discovery';

const REPO_ROOT = path.resolve(process.env.SPEC_REPO_ROOT ?? path.join(__dirname, '../..'));
const ARTIFACTS_DIR =
  process.env.SPEC_ARTIFACTS_DIR ?? path.join(REPO_ROOT, 'evidence', 'spec-runs');

function jsonContent(data: unknown) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
  };
}

function summarizeRun(r: RunResult) {
  return {
    runId: r.runId,
    projectId: r.projectId,
    suiteId: r.suiteId,
    caseId: r.caseId,
    caseName: r.caseName,
    status: r.status,
    durationMs: r.durationMs,
    error: r.error,
    steps: r.steps,
    artifacts: r.artifacts,
  };
}

const server = new McpServer({
  name: 'harjot-spec-playwright',
  version: '1.0.0',
});

server.tool(
  'list_projects',
  'List spec-driven Playwright projects under spec-projects/',
  z.object({}),
  async () => {
    const projects = discoverProjects(REPO_ROOT).map((p) => ({
      id: p.id,
      name: p.name,
      baseUrl: p.baseUrl,
      path: p.rootDir,
    }));
    return jsonContent({ projects });
  },
);

server.tool(
  'list_suites',
  'List suites and case counts for a project',
  { projectId: z.string().describe('Project id from project.yaml') },
  async ({ projectId }) => {
    const suites = discoverSuites(REPO_ROOT, projectId);
    return jsonContent({ projectId, suites });
  },
);

server.tool(
  'list_test_cases',
  'List test cases for a project, optionally filtered by suite',
  {
    projectId: z.string(),
    suiteId: z.string().optional(),
  },
  async ({ projectId, suiteId }) => {
    const cases = discoverTestCases(REPO_ROOT, projectId, suiteId).map((c) => ({
      id: c.id,
      name: c.name,
      suite: c.suite,
      tags: c.tags,
      filePath: c.filePath,
      stepCount: c.steps.length,
    }));
    return jsonContent({ projectId, suiteId: suiteId ?? null, testCases: cases });
  },
);

server.tool(
  'run_test_case',
  'Execute a single YAML spec test case with Playwright',
  {
    projectId: z.string(),
    caseId: z.string(),
    headless: z.boolean().optional().describe('Default true'),
  },
  async ({ projectId, caseId, headless }) => {
    const testCase = resolveCase(REPO_ROOT, projectId, caseId);
    const result = await runTestCase(testCase, {
      artifactsDir: ARTIFACTS_DIR,
      headless: headless ?? true,
    });
    return jsonContent(summarizeRun(result));
  },
);

server.tool(
  'run_suite',
  'Run all test cases in a suite',
  {
    projectId: z.string(),
    suiteId: z.string(),
    headless: z.boolean().optional(),
  },
  async ({ projectId, suiteId, headless }) => {
    const cases = discoverTestCases(REPO_ROOT, projectId, suiteId);
    if (cases.length === 0) {
      return jsonContent({
        projectId,
        suiteId,
        status: 'failed',
        error: 'No test cases found for suite',
        results: [],
      });
    }
    const results = await runCases(cases, {
      artifactsDir: ARTIFACTS_DIR,
      headless: headless ?? true,
    });
    const status = results.every((r) => r.status === 'passed') ? 'passed' : 'failed';
    return jsonContent({
      projectId,
      suiteId,
      status,
      passed: results.filter((r) => r.status === 'passed').length,
      failed: results.filter((r) => r.status === 'failed').length,
      results: results.map(summarizeRun),
    });
  },
);

server.tool(
  'run_project',
  'Run every test case in a project',
  {
    projectId: z.string(),
    headless: z.boolean().optional(),
  },
  async ({ projectId, headless }) => {
    const project = loadProject(path.join(getProjectsRoot(REPO_ROOT), projectId));
    const cases = loadAllTestCases(project);
    const results = await runCases(cases, {
      artifactsDir: ARTIFACTS_DIR,
      headless: headless ?? true,
    });
    const status = results.every((r) => r.status === 'passed') ? 'passed' : 'failed';
    return jsonContent({
      projectId,
      status,
      passed: results.filter((r) => r.status === 'passed').length,
      failed: results.filter((r) => r.status === 'failed').length,
      results: results.map(summarizeRun),
    });
  },
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});