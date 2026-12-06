/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {describe, expect, it, jest} from '@jest/globals';
import {RuleTester} from 'eslint';
import {allRules} from '../src/shared/ReactCompiler';
import {parse} from '../src/shared/FlowParser';

// The www build replaces src/shared/FlowParser.js with this fork (see
// scripts/rollup/forks.js), which parses with flow-parser.
jest.mock('../src/shared/FlowParser', () =>
  jest.requireActual('../src/shared/forks/FlowParser.www'),
);

const ESLintTesterV8 = require('eslint-v8').RuleTester;

/**
 * A string template tag that removes padding from the left side of multi-line strings
 * @param {Array} strings array of code strings (only one expected)
 */
function normalizeIndent(strings: TemplateStringsArray): string {
  const codeLines = strings[0]?.split('\n') ?? [];
  const leftPadding = codeLines[1]?.match(/\s+/)![0] ?? '';
  return codeLines.map(line => line.slice(leftPadding.length)).join('\n');
}

type CompilerTestCases = {
  valid: RuleTester.ValidTestCase[];
  invalid: RuleTester.InvalidTestCase[];
};

const tests: CompilerTestCases = {
  valid: [],
  invalid: [
    {
      name: '[www] Checks files that use match',
      filename: 'component.js',
      code: normalizeIndent`
        component MyComponent(a: {key: string}, kind: string) {
          a.key = match (kind) {
            'a' => 'A',
            _ => 'other',
          };
          return <div />;
        }
      `,
      errors: [{message: /Modifying component props/}],
    },
    {
      name: '[www] Checks files that declare records',
      filename: 'component.js',
      code: normalizeIndent`
        record Point {
          x: number,
        }

        component MyComponent(a: {key: string}) {
          a.key = 'value';
          return <div />;
        }
      `,
      errors: [{message: /Modifying component props/}],
    },
    {
      name: '[www] Checks files that use decorators',
      filename: 'component.js',
      code: normalizeIndent`
        @observer
        class Store {}

        component MyComponent(a: {key: string}) {
          a.key = 'value';
          return <div />;
        }
      `,
      errors: [{message: /Modifying component props/}],
    },
  ],
};

const eslintTester = new ESLintTesterV8({
  parser: require.resolve('hermes-eslint'),
  parserOptions: {
    sourceType: 'module',
    enableExperimentalComponentSyntax: true,
  },
});
eslintTester.run('react-compiler (www)', allRules['immutability'].rule, tests);

// Parse with the options hermes-eslint and flow-eslint use. They read every
// file as Flow: in a file without `@flow`, `useState<number>(0)` would
// otherwise be two comparisons rather than a hook call
const noFlowPragmaTests: CompilerTestCases = {
  valid: [],
  invalid: [
    {
      name: '[www] Reads files without @flow as Flow, like ESLint does',
      filename: 'component.js',
      code: normalizeIndent`
        component MyComponent() {
          const [count, setCount] = useState<number>(0);
          setCount(count + 1);
          return <div>{count}</div>;
        }
      `,
      errors: [{message: /Cannot call setState during render/}],
    },
    {
      name: '[www] Accepts return outside a function, like ESLint does',
      filename: 'component.js',
      code: normalizeIndent`
        if (typeof window === 'undefined') {
          return;
        }

        component MyComponent() {
          const [count, setCount] = useState(0);
          setCount(count + 1);
          return <div>{count}</div>;
        }
      `,
      errors: [{message: /Cannot call setState during render/}],
    },
  ],
};
eslintTester.run(
  'react-compiler (www) set-state-in-render',
  allRules['set-state-in-render'].rule,
  noFlowPragmaTests,
);

describe('FlowParser (www)', () => {
  // hermes-eslint can't parse these, so they can't go through RuleTester above
  it.each([
    ['a definite assignment assertion', 'class Box { value!: number; }'],
    ['readonly', 'type Props = { readonly label: string };'],
    ['in/out variance', 'type Box<in T, out U> = (T) => U;'],
    [
      'export async component',
      'export async component Page() { return <div />; }',
    ],
  ])('parses %s', (_, code) => {
    const ast = parse(code, {
      babel: true,
      enableExperimentalComponentSyntax: true,
      sourceFilename: 'component.js',
      sourceType: 'module',
    });
    expect(ast.type).toBe('File');
  });
});
