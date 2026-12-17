import path from 'node:path';
import {
  discoverProjects,
  discoverTestCases,
  resolveCase,
  getProjectsRoot,
} from './discovery';
import { loadProject, loadAllTestCases } from './loader';
import { runCases, runTestCase } from './runner';

const REPO_ROOT = path.resolve(process.cwd());
const ARTIFACTS_DIR = path.join(REPO_ROOT, 'evidence', 'spec-runs');

function usage(): never {
  console.error(`Usage:
  npx tsx spec-driven/src/cli.ts list-projects
  npx tsx spec-driven/src/cli.ts list-cases <projectId> [suiteId]
  npx tsx spec-driven/src/cli.ts run-case <projectId> <caseId>
  npx tsx spec-driven/src/cli.ts run-suite <projectId> <suiteId>
  npx tsx spec-driven/src/cli.ts run-project <projectId>
`);
  process.exit(1);
}

async function main() {
  const [, , command, ...args] = process.argv;
  if (!command) usage();

  const runnerOpts = { artifactsDir: ARTIFACTS_DIR, headless: true };

  switch (command) {
    case 'list-projects': {
      const projects = discoverProjects(REPO_ROOT);
      console.log(JSON.stringify(projects, null, 2));
      break;
    }
    case 'list-cases': {
      const [projectId, suiteId] = args;
      if (!projectId) usage();
      const cases = discoverTestCases(REPO_ROOT, projectId, suiteId);
      console.log(JSON.stringify(cases.map((c) => ({ id: c.id, suite: c.suite, name: c.name })), null, 2));
      break;
    }
    case 'run-case': {
      const [projectId, caseId] = args;
      if (!projectId || !caseId) usage();
      const testCase = resolveCase(REPO_ROOT, projectId, caseId);
      const result = await runTestCase(testCase, runnerOpts);
      console.log(JSON.stringify(result, null, 2));
      process.exit(result.status === 'passed' ? 0 : 1);
    }
    case 'run-suite': {
      const [projectId, suiteId] = args;
      if (!projectId || !suiteId) usage();
      const cases = discoverTestCases(REPO_ROOT, projectId, suiteId);
      const results = await runCases(cases, runnerOpts);
      console.log(JSON.stringify(results, null, 2));
      process.exit(results.every((r) => r.status === 'passed') ? 0 : 1);
    }
    case 'run-project': {
      const [projectId] = args;
      if (!projectId) usage();
      const project = loadProject(path.join(getProjectsRoot(REPO_ROOT), projectId));
      const results = await runCases(loadAllTestCases(project), runnerOpts);
      console.log(JSON.stringify(results, null, 2));
      process.exit(results.every((r) => r.status === 'passed') ? 0 : 1);
    }
    default:
      usage();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});