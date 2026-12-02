// Public surface of trapezoidal-rule-integration-ts.
//
// The library is intentionally tiny: one pure function plus a couple of
// helpers that make the numeric behaviour explicit at the call site.
export {
  trapezoid,
  trapezoidWithNodes,
  cumulativeIntegral,
  IntegrationError,
} from './core.js';
