import { Parser } from 'expr-eval';
import { CalculateOutput, DIVISION_BY_ZERO_ERROR } from './calculator';

const parser = new Parser({
  allowMemberAccess: false,
  operators: {
    assignment: false,
    comparison: false,
    concatenate: false,
    conditional: false,
    fndef: false,
    in: false,
    logical: false,
  },
});

export const ERROR_INVALID_EXPRESSION = 'Error: invalid expression';
export const ERROR_OUT_OF_RANGE = 'Error: out of range';
export const ERROR_EMPTY_EXPRESSION = 'Error: empty expression';

// expr-eval returns Infinity for a zero divisor; throwing here keeps that case
// distinct from an overflow, which is also a non-finite result. `binaryOps` is
// an undocumented Parser internal (stable across 2.0.x) that Expression
// evaluates against; the guard fails fast if a library upgrade drops it,
// instead of silently reporting div-by-zero as out of range.
type BinaryOperators = { '/': (a: number, b: number) => number };
const operators = parser as unknown as { binaryOps: BinaryOperators };
if (typeof operators.binaryOps?.['/'] !== 'function') {
  throw new Error('expr-eval Parser.binaryOps["/"] is unavailable');
}
operators.binaryOps['/'] = (a: number, b: number): number => {
  if (b === 0) {
    throw new Error(DIVISION_BY_ZERO_ERROR);
  }
  return a / b;
};

const EXPRESSION_CHARS = /^[0-9+\-*/(). ]$/;
// Whole-string guard so the evaluator itself stays arithmetic-only, even when
// called directly without the input mask. Blocks `^`, `%`, `e`, and functions.
const ARITHMETIC_EXPRESSION = /^[0-9+\-*/(). ]+$/;

export interface TextEdit {
  text: string;
  cursor: number;
}

export const isValidExpressionInput = (
  current: string,
  newChar: string,
  beforeCursor: string = current
): boolean => {
  if (newChar.length !== 1) {
    return false;
  }
  if (!EXPRESSION_CHARS.test(newChar)) {
    return false;
  }
  if (newChar === ')' && !beforeCursor.includes('(')) {
    return false;
  }
  return true;
};

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

export const insertAt = (
  text: string,
  cursor: number,
  newChar: string
): TextEdit => {
  const position = clamp(cursor, 0, text.length);
  return {
    text: text.slice(0, position) + newChar + text.slice(position),
    cursor: position + 1,
  };
};

export const deleteBefore = (text: string, cursor: number): TextEdit => {
  const position = clamp(cursor, 0, text.length);
  if (position === 0) {
    return { text, cursor: position };
  }
  return {
    text: text.slice(0, position - 1) + text.slice(position),
    cursor: position - 1,
  };
};

export const evaluateExpression = (input: string): CalculateOutput => {
  const trimmed = input.trim();
  if (trimmed === '') {
    return { error: ERROR_EMPTY_EXPRESSION };
  }
  if (!ARITHMETIC_EXPRESSION.test(trimmed)) {
    return { error: ERROR_INVALID_EXPRESSION };
  }
  try {
    const output = parser.parse(trimmed).evaluate();
    if (typeof output !== 'number' || !Number.isFinite(output)) {
      return { error: ERROR_OUT_OF_RANGE };
    }
    return { result: output };
  } catch (error) {
    if (error instanceof Error && error.message === DIVISION_BY_ZERO_ERROR) {
      return { error: DIVISION_BY_ZERO_ERROR };
    }
    return { error: ERROR_INVALID_EXPRESSION };
  }
};
