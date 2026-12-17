import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseProjectYaml, parseTestCaseYaml, parseStep } from '../src/loader';

describe('spec parser', () => {
  it('parses project.yaml', () => {
    const project = parseProjectYaml(
      `id: demo\nname: Demo\nbaseUrl: https://example.com\n`,
      '/tmp/demo',
    );
    assert.equal(project.id, 'demo');
    assert.equal(project.baseUrl, 'https://example.com');
  });

  it('parses test case with steps', () => {
    const testCase = parseTestCaseYaml(
      `id: t1\nname: Test one\nsteps:\n  - action: navigate\n    path: /\n  - action: assertVisible\n    locator: text=Hello\n`,
      '/tmp/t1.yaml',
      'demo',
      'https://example.com',
      'smoke',
    );
    assert.equal(testCase.id, 't1');
    assert.equal(testCase.suite, 'smoke');
    assert.equal(testCase.steps.length, 2);
    assert.equal(testCase.steps[0].action, 'navigate');
  });

  it('rejects unknown action', () => {
    assert.throws(() => parseStep({ action: 'eval' }, 0), /unsupported action/);
  });

  it('requires steps array', () => {
    assert.throws(
      () =>
        parseTestCaseYaml(
          `id: x\nsteps: []\n`,
          '/tmp/x.yaml',
          'p',
          'https://example.com',
          's',
        ),
      /non-empty array/,
    );
  });
});