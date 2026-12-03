import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  trapezoid,
  trapezoidWithNodes,
  cumulativeIntegral,
  IntegrationError,
} from '../src/index.js';

const EPS = 1e-9;

function close(got, want, eps = EPS) {
  assert.ok(
    Math.abs(got - want) < eps,
    `expected ${got} to be within ${eps} of ${want}`,
  );
}

test('uniform spacing matches the textbook h/2 * (y0 + 2y1 + ... + yn) form', () => {
  // f(x) = x on [0, 4] with h = 1 -> exact integral 8.
  const xs = [0, 1, 2, 3, 4];
  const ys = [0, 1, 2, 3, 4];
  close(trapezoid(xs, ys), 8);
});

test('unequal spacing gives the exact result for a linear function', () => {
  // For a straight line the trapezoidal rule is exact regardless of spacing.
  // f(x) = 2x + 1 on [1, 5] -> integral = x^2 + x from 1 to 5 = 30 - 2 = 28.
  const xs = [1, 1.5, 2, 4, 5];
  const ys = xs.map((x) => 2 * x + 1);
  close(trapezoid(xs, ys), 28);
});

test('two samples is the minimum accepted input', () => {
  // A single trapezoid: width 2, heights 0 and 4 -> area 4.
  close(trapezoid([0, 2], [0, 4]), 4);
});

test('constant function integrates to value times width', () => {
  const xs = [0, 0.3, 1.1, 2.7, 5];
  const ys = xs.map(() => 3);
  close(trapezoid(xs, ys), 15);
});

test('negative values are handled', () => {
  // f(x) = -x on [0, 4] -> exact integral -8.
  const xs = [0, 1, 2, 3, 4];
  const ys = xs.map((x) => -x);
  close(trapezoid(xs, ys), -8);
});

test('sign change across zero is handled', () => {
  // Symmetric tent: 0 at 0, 1 at 1, 0 at 2 -> area 1.
  close(trapezoid([0, 1, 2], [0, 1, 0]), 1);
});

test('trapezoidWithNodes returns the total and each segment', () => {
  const { total, segments } = trapezoidWithNodes([0, 1, 3], [0, 2, 2]);
  // segment 0: (1 - 0) * (0 + 2) / 2 = 1
  // segment 1: (3 - 1) * (2 + 2) / 2 = 4
  close(total, 5);
  assert.equal(segments.length, 2);
  close(segments[0], 1);
  close(segments[1], 4);
  close(
    segments.reduce((a, b) => a + b, 0),
    total,
  );
});

test('cumulativeIntegral starts at zero and ends at the total', () => {
  const xs = [0, 1, 3];
  const ys = [0, 2, 2];
  const acc = cumulativeIntegral(xs, ys);
  assert.equal(acc.length, xs.length);
  close(acc[0], 0);
  close(acc[1], 1);
  close(acc[2], 5);
  close(acc[acc.length - 1], trapezoid(xs, ys));
});

test('rejects mismatched lengths', () => {
  assert.throws(() => trapezoid([0, 1, 2], [0, 1]), IntegrationError);
});

test('rejects fewer than two samples', () => {
  assert.throws(() => trapezoid([0], [1]), IntegrationError);
  assert.throws(() => trapezoid([], []), IntegrationError);
});

test('rejects non-increasing x', () => {
  assert.throws(() => trapezoid([0, 1, 1], [0, 1, 2]), IntegrationError);
  assert.throws(() => trapezoid([0, 2, 1], [0, 1, 2]), IntegrationError);
});

test('rejects non-finite values', () => {
  assert.throws(() => trapezoid([0, 1, 2], [0, NaN, 2]), IntegrationError);
  assert.throws(() => trapezoid([0, 1, 2], [0, Infinity, 2]), IntegrationError);
  assert.throws(() => trapezoid([0, NaN, 2], [0, 1, 2]), IntegrationError);
});

test('rejects non-array input', () => {
  assert.throws(() => trapezoid('0,1', [0, 1]), IntegrationError);
  assert.throws(() => trapezoid([0, 1], null), IntegrationError);
});

test('non-finite rejection also applies to the helper functions', () => {
  assert.throws(() => trapezoidWithNodes([0, 1, 2], [0, NaN, 2]), IntegrationError);
  assert.throws(() => cumulativeIntegral([0, 1, 2], [0, NaN, 2]), IntegrationError);
});

test('very small segment widths do not lose the contribution', () => {
  // Two segments of width 1e-6 and 1e-6 with height 1 each -> total 1e-6.
  const xs = [0, 1e-6, 2e-6];
  const ys = [1, 1, 1];
  close(trapezoid(xs, ys), 2e-6, 1e-18);
});
