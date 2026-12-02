// Composite trapezoidal rule for unequally spaced samples.
//
// The classic textbook form assumes a uniform spacing h. Real data (sensor
// logs, simulation output, event streams) almost never has uniform spacing,
// so the implementation sums the per-segment trapezoid areas directly:
//
//     area_i = (x_{i+1} - x_i) * (y_i + y_{i+1}) / 2
//
// This is algebraically identical to the uniform formula when the spacing is
// constant, and it is the only correct choice when it is not. We deliberately
// do NOT attempt to smooth or resample the input: resampling would introduce
// an interpolation model the caller never asked for.

/**
 * Error thrown for malformed input (mismatched lengths, too few points,
 * non-finite values, non-strictly-increasing x).
 *
 * A dedicated class is used rather than a bare Error so callers can catch it
 * without string matching, which is brittle.
 */
export class IntegrationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'IntegrationError';
  }
}

/**
 * Validate that xs and ys form a usable sample set.
 *
 * Rules, chosen once and documented in the README:
 *   - xs and ys must have the same length
 *   - at least two samples are required (one segment)
 *   - every value must be finite (NaN and Infinity are rejected)
 *   - xs must be strictly increasing, so each segment has positive width
 *
 * Strict increase is enforced because a zero-width or negative-width segment
 * silently corrupts the sum; rejecting it early is friendlier than returning
 * a number that is quietly wrong.
 */
function assertSamples(xs, ys) {
  if (!Array.isArray(xs) || !Array.isArray(ys)) {
    throw new IntegrationError('xs and ys must be arrays');
  }
  if (xs.length !== ys.length) {
    throw new IntegrationError(
      `xs and ys must have the same length (got ${xs.length} and ${ys.length})`,
    );
  }
  if (xs.length < 2) {
    throw new IntegrationError('at least two samples are required');
  }
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    const y = ys[i];
    if (typeof x !== 'number' || !Number.isFinite(x)) {
      throw new IntegrationError(`xs[${i}] is not a finite number`);
    }
    if (typeof y !== 'number' || !Number.isFinite(y)) {
      throw new IntegrationError(`ys[${i}] is not a finite number`);
    }
    if (i > 0 && x <= xs[i - 1]) {
      throw new IntegrationError(
        `xs must be strictly increasing; xs[${i}] = ${x} is not greater than xs[${i - 1}] = ${xs[i - 1]}`,
      );
    }
  }
}

/**
 * Approximate the definite integral of a sampled function over [xs[0], xs[n-1]]
 * using the composite trapezoidal rule.
 *
 * @param {number[]} xs strictly increasing sample positions
 * @param {number[]} ys sampled values, same length as xs
 * @returns {number} the approximate integral
 * @throws {IntegrationError} on malformed input
 */
export function trapezoid(xs, ys) {
  assertSamples(xs, ys);
  let total = 0;
  for (let i = 0; i < xs.length - 1; i++) {
    const dx = xs[i + 1] - xs[i];
    total += (dx * (ys[i] + ys[i + 1])) / 2;
  }
  return total;
}

/**
 * Approximate the integral and also return the per-segment areas.
 *
 * Returning the segments alongside the total is useful for diagnostics: a
 * caller can spot a single segment dominating the sum, which usually means a
 * gap in the sample data rather than a real feature of the function.
 *
 * @param {number[]} xs strictly increasing sample positions
 * @param {number[]} ys sampled values, same length as xs
 * @returns {{total: number, segments: number[]}} total and segment areas
 * @throws {IntegrationError} on malformed input
 */
export function trapezoidWithNodes(xs, ys) {
  assertSamples(xs, ys);
  const segments = new Array(xs.length - 1);
  let total = 0;
  for (let i = 0; i < xs.length - 1; i++) {
    const dx = xs[i + 1] - xs[i];
    const area = (dx * (ys[i] + ys[i + 1])) / 2;
    segments[i] = area;
    total += area;
  }
  return { total, segments };
}

/**
 * Running integral at each sample position.
 *
 * cumulative[0] is always 0 and cumulative[i] is the integral over
 * [xs[0], xs[i]]. The array has the same length as xs. This is the natural
 * shape for plotting an integral against the original x axis.
 *
 * @param {number[]} xs strictly increasing sample positions
 * @param {number[]} ys sampled values, same length as xs
 * @returns {number[]} cumulative integral values, length === xs.length
 * @throws {IntegrationError} on malformed input
 */
export function cumulativeIntegral(xs, ys) {
  assertSamples(xs, ys);
  const out = new Array(xs.length);
  out[0] = 0;
  let running = 0;
  for (let i = 0; i < xs.length - 1; i++) {
    const dx = xs[i + 1] - xs[i];
    running += (dx * (ys[i] + ys[i + 1])) / 2;
    out[i + 1] = running;
  }
  return out;
}
