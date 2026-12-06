/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {parse as parseWithFlowParser} from 'flow-parser';

// www lints Flow with flow-eslint, which is built on flow-parser. Parse with
// the options flow-eslint uses (every file is Flow, `return` allowed outside a
// function) so the compiler rules read files the way ESLint does. hermes-parser
// doesn't parse newer Flow syntax such as `match`, records or `value!: T`, and
// without `flow: 'all'` a file with no Flow pragma reads `useState<T>(x)` as
// two comparisons and fails on `new Map<K, V>()`.
export function parse(code, options) {
  return parseWithFlowParser(code, {
    ...options,
    allowReturnOutsideFunction: true,
    flow: 'all',
  });
}
