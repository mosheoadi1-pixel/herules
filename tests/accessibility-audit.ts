import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

function luminance(color: string) {
  return color.match(/\d+/g)!.slice(0, 3).map(Number).map(channel => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }).reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
}

export async function auditAccessibility(page: any, surface: string) {
  const path = process.env.HR_AXE_SCRIPT;
  if (!path) return;
  if (!(await page.evaluate(() => Boolean((window as any).axe)))) await page.evaluate(await readFile(path, 'utf8'));
  const result = await page.evaluate(async () => {
    const { violations, incomplete } = await (window as any).axe.run({
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    });
    const textareas = [...document.querySelectorAll('textarea')].filter(field => field.getClientRects().length > 0).map(field => {
      const style = getComputedStyle(field);
      return [style.color, style.backgroundColor];
    });
    return {
      violations: violations.map(({ id, nodes }: any) => ({ id, targets: nodes.map(({ target, failureSummary }: any) => [target, failureSummary]) })),
      manual: incomplete.map(({ id, nodes }: any) => ({ id, targets: nodes.map(({ target }: any) => target) })),
      textareas,
    };
  });
  const textareaContrast = result.textareas.map(([color, background]: string[]) => {
    const foreground = luminance(color), surface = luminance(background);
    return (Math.max(foreground, surface) + 0.05) / (Math.min(foreground, surface) + 0.05);
  });
  console.log(`Accessibility audit · ${surface}: ${JSON.stringify({ ...result, textareaContrast })}`);
  assert.deepEqual(result.violations, [], surface);
  assert.ok(textareaContrast.every((ratio: number) => ratio >= 4.5), `${surface}: textarea contrast`);
}
