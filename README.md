# trapezoidal-rule-integration-ts

Approximates definite integrals of sampled functions using the composite
trapezoidal rule with unequally spaced nodes.

```js
import { trapezoid, trapezoidWithNodes, cumulativeIntegral } from './src/index.js';

// Sample positions do not have to be evenly spaced.
const xs = [0, 0.5, 2, 3, 7];
const ys = xs.map((x) => x * x);

const total = trapezoid(xs, ys);
console.log(total); // approximate integral of x^2 over [0, 7]

const { total: sameTotal, segments } = trapezoidWithNodes(xs, ys);
console.log(sameTotal, segments); // per-segment areas for inspection

const running = cumulativeIntegral(xs, ys);
console.log(running); // integral at each sample position, running[0] === 0
```

The package is ESM-only and has no dependencies. Run the tests with
`node --test test/`.

## Why this exists

The textbook trapezoidal rule is usually written for a fixed step size `h`.
Real sample data rarely has one: sensor readings arrive at irregular
intervals, simulation output is refined only where it is interesting, and
event streams simply do not tick evenly. The composite rule applied segment
by segment,

```
area_i = (x_{i+1} - x_i) * (y_i + y_{i+1}) / 2
```

is exact for linear functions on any spacing and reduces to the familiar
`h/2 * (y_0 + 2y_1 + ... + y_n)` when the spacing happens to be uniform. The
trade-off is deliberate: the library does no resampling and no interpolation.
If you hand it uneven samples you get the trapezoids over those samples,
which is the honest answer for the data you actually have.

## API

- `trapezoid(xs, ys)` returns the approximate integral over
  `[xs[0], xs[xs.length - 1]]`.
- `trapezoidWithNodes(xs, ys)` returns `{ total, segments }`, where `segments[i]`
  is the area of the trapezoid between `xs[i]` and `xs[i + 1]`.
- `cumulativeIntegral(xs, ys)` returns an array the same length as `xs`, where
  element `i` is the integral over `[xs[0], xs[i]]`. The first element is
  always `0`.
- `IntegrationError` is thrown for malformed input.

## The edge you will hit

`xs` must be **strictly increasing**. Repeated or decreasing positions are
rejected rather than silently summed, because a zero-width or negative-width
segment corrupts the total in a way that is hard to notice. If your data has
duplicate timestamps, deduplicate or aggregate them before calling in. Values
must also be finite numbers: `NaN` and `Infinity` are rejected for the same
reason.

At least two samples are required; a single point describes no interval.

## Performance

The window keeps a bounded buffer, so `push` is constant time and memory does not
grow with the length of the stream. `peak` and `trough` are linear in the window
size, which is the trade that keeps `push` cheap.

