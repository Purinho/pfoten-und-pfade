import fs from 'node:fs';
import path from 'node:path';
import type {
  FullResult,
  Reporter,
  TestCase,
  TestResult,
} from '@playwright/test/reporter';

interface CompactFailure {
  title: string;
  project: string;
  errorLines: string[];
  screenshots: string[];
}

function stripAnsi(input: string): string {
  return input.replace(/\u001b\[[0-9;]*m/g, '');
}

class CompactReporter implements Reporter {
  private passed = 0;
  private failed = 0;
  private skipped = 0;
  private failures: CompactFailure[] = [];

  onTestEnd(test: TestCase, result: TestResult): void {
    if (result.status === 'passed') {
      this.passed += 1;
      return;
    }
    if (result.status === 'skipped') {
      this.skipped += 1;
      return;
    }
    this.failed += 1;
    const rawError =
      result.errors.length > 0
        ? result.errors.map((e) => e.message ?? e.stack ?? '').join('\n')
        : (result.error?.message ?? '');
    const errorLines = stripAnsi(rawError)
      .split(/\r?\n/)
      .filter((line) => line.trim().length > 0)
      .slice(0, 10);
    const screenshots = result.attachments
      .filter((a) => a.contentType.startsWith('image/') && a.path)
      .map((a) => a.path as string);
    this.failures.push({
      title: test.titlePath().slice(1).join(' > '),
      project: test.parent.project()?.name ?? 'default',
      errorLines,
      screenshots,
    });
  }

  onError(error: { message?: string; stack?: string }): void {
    const text = stripAnsi(error.message ?? error.stack ?? 'Unknown Playwright error');
    console.log(`[e2e] ERROR ${text.split(/\r?\n/).slice(0, 6).join('\n  ')}`);
  }

  onEnd(result: FullResult): void {
    const durationSec = (result.duration / 1000).toFixed(1);
    const summary = {
      status: this.failed === 0 && result.status === 'passed' ? 'PASS' : 'FAIL',
      passed: this.passed,
      failed: this.failed,
      skipped: this.skipped,
      durationSec: Number(durationSec),
      failures: this.failures,
    };

    const outDir = path.resolve(process.cwd(), 'test-results');
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'summary.json'), JSON.stringify(summary, null, 2));

    console.log(
      `[e2e] ${summary.status} passed=${summary.passed} failed=${summary.failed} skipped=${summary.skipped} duration=${durationSec}s`,
    );

    if (this.failures.length > 0) {
      for (const fail of this.failures) {
        console.log(`\n- FAIL [${fail.project}] ${fail.title}`);
        for (const line of fail.errorLines) {
          console.log(`  ${line}`);
        }
        for (const shot of fail.screenshots) {
          console.log(`  screenshot: ${shot}`);
        }
      }
    }
  }
}

export default CompactReporter;
