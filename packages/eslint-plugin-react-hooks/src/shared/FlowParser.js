/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

// Parses files that aren't TypeScript for the compiler rules. The www build
// replaces this module with ./forks/FlowParser.www.js (see
// scripts/rollup/forks.js).
export {parse} from 'hermes-parser';
