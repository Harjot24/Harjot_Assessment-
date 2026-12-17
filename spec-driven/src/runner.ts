import fs from 'node:fs';
import path from 'node:path';
import { chromium, type Browser, type BrowserContext } from 'playwright';
import { resolveLocator } from './locator';
import type { RunResult, SpecStep, SpecTestCase, StepResult } from './types';

export type RunnerOptions = {
  headless?: boolean;
  artifactsDir: string;
  testIdAttribute?: string;
  defaultTimeoutMs?: number;
};

function joinUrl(baseUrl: string, pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl) || pathOrUrl.startsWith('file://')) {
    return pathOrUrl;
  }
  const base = baseUrl.replace(/\/$/, '');
  const suffix = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${base}${suffix}`;
}

async function runStep(
  page: import('playwright').Page,
  step: SpecStep,
  index: number,
  baseUrl: string,
  testIdAttribute: string,
  defaultTimeoutMs: number,
): Promise<StepResult> {
  const started = Date.now();
  const timeout = step.timeoutMs ?? defaultTimeoutMs;
  try {
    switch (step.action) {
      case 'navigate': {
        const target = step.url ?? step.path;
        if (!target) {
          throw new Error('navigate requires url or path');
        }
        await page.goto(joinUrl(baseUrl, target), { timeout });
        break;
      }
      case 'click': {
        if (!step.locator) throw new Error('click requires locator');
        await resolveLocator(page, step.locator, testIdAttribute).click({ timeout });
        break;
      }
      case 'fill': {
        if (!step.locator || step.value === undefined) {
          throw new Error('fill requires locator and value');
        }
        await resolveLocator(page, step.locator, testIdAttribute).fill(step.value, { timeout });
        break;
      }
      case 'press': {
        if (!step.locator || !step.key) {
          throw new Error('press requires locator and key');
        }
        await resolveLocator(page, step.locator, testIdAttribute).press(step.key, { timeout });
        break;
      }
      case 'assertVisible': {
        if (!step.locator) throw new Error('assertVisible requires locator');
        await resolveLocator(page, step.locator, testIdAttribute).waitFor({
          state: 'visible',
          timeout,
        });
        break;
      }
      case 'assertHidden': {
        if (!step.locator) throw new Error('assertHidden requires locator');
        await resolveLocator(page, step.locator, testIdAttribute).waitFor({
          state: 'hidden',
          timeout,
        });
        break;
      }
      case 'assertText': {
        if (!step.locator || step.text === undefined) {
          throw new Error('assertText requires locator and text');
        }
        const locator = resolveLocator(page, step.locator, testIdAttribute);
        await locator.waitFor({ state: 'visible', timeout });
        const content = await locator.textContent({ timeout });
        if (content === null || !content.includes(step.text)) {
          throw new Error(
            `Expected text to include "${step.text}" but got "${content ?? ''}"`,
          );
        }
        break;
      }
      case 'assertUrl': {
        const pattern = step.pattern ?? step.url;
        if (!pattern) throw new Error('assertUrl requires pattern or url');
        const current = page.url();
        if (pattern.includes('*')) {
          const re = new RegExp(
            `^${pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`,
          );
          if (!re.test(current)) {
            throw new Error(`URL "${current}" does not match pattern "${pattern}"`);
          }
        } else if (current !== pattern && !current.includes(pattern)) {
          throw new Error(`URL "${current}" does not match "${pattern}"`);
        }
        break;
      }
      case 'waitForSelector': {
        if (!step.locator) throw new Error('waitForSelector requires locator');
        await resolveLocator(page, step.locator, testIdAttribute).waitFor({
          state: 'attached',
          timeout,
        });
        break;
      }
      default:
        throw new Error(`Unsupported action: ${step.action as string}`);
    }
    return {
      index,
      action: step.action,
      status: 'passed',
      durationMs: Date.now() - started,
    };
  } catch (err) {
    return {
      index,
      action: step.action,
      status: 'failed',
      message: err instanceof Error ? err.message : String(err),
      durationMs: Date.now() - started,
    };
  }
}

export async function runTestCase(
  testCase: SpecTestCase,
  options: RunnerOptions,
): Promise<RunResult> {
  const runId = `${testCase.projectId}-${testCase.id}-${Date.now()}`;
  const runDir = path.join(options.artifactsDir, runId);
  fs.mkdirSync(runDir, { recursive: true });

  const startedAt = new Date().toISOString();
  const overallStart = Date.now();
  const testIdAttribute = options.testIdAttribute ?? 'data-test';
  const defaultTimeoutMs = options.defaultTimeoutMs ?? 20_000;

  let browser: Browser | undefined;
  let context: BrowserContext | undefined;
  const stepResults: StepResult[] = [];
  const artifacts: RunResult['artifacts'] = {};

  try {
    browser = await chromium.launch({ headless: options.headless ?? true });
    context = await browser.newContext({
      baseURL: testCase.baseUrl,
    });
    await context.tracing.start({ screenshots: true, snapshots: true, sources: true });
    const page = await context.newPage();

    for (let i = 0; i < testCase.steps.length; i++) {
      const result = await runStep(
        page,
        testCase.steps[i],
        i,
        testCase.baseUrl ?? '',
        testIdAttribute,
        defaultTimeoutMs,
      );
      stepResults.push(result);
      if (result.status === 'failed') {
        const screenshotPath = path.join(runDir, 'failure.png');
        await page.screenshot({ path: screenshotPath, fullPage: true });
        artifacts.screenshot = screenshotPath;
        break;
      }
    }

    const tracePath = path.join(runDir, 'trace.zip');
    await context.tracing.stop({ path: tracePath });
    artifacts.trace = tracePath;

    const failed = stepResults.find((s) => s.status === 'failed');
    return {
      runId,
      projectId: testCase.projectId,
      suiteId: testCase.suite,
      caseId: testCase.id,
      caseName: testCase.name,
      status: failed ? 'failed' : 'passed',
      startedAt,
      durationMs: Date.now() - overallStart,
      steps: stepResults,
      error: failed?.message,
      artifacts,
    };
  } catch (err) {
    return {
      runId,
      projectId: testCase.projectId,
      suiteId: testCase.suite,
      caseId: testCase.id,
      caseName: testCase.name,
      status: 'failed',
      startedAt,
      durationMs: Date.now() - overallStart,
      steps: stepResults,
      error: err instanceof Error ? err.message : String(err),
      artifacts,
    };
  } finally {
    await context?.close().catch(() => undefined);
    await browser?.close().catch(() => undefined);
  }
}

export async function runCases(
  cases: SpecTestCase[],
  options: RunnerOptions,
): Promise<RunResult[]> {
  const results: RunResult[] = [];
  for (const testCase of cases) {
    results.push(await runTestCase(testCase, options));
  }
  return results;
}