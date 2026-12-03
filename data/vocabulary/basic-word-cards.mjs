import { createRequire } from 'node:module';

// Static MDX is loaded natively from the staged tree, outside the bundler.
// Match the existing supplemental deck's JSON loading convention.
const require = createRequire(import.meta.url);

export const basicWords01 = require('./basic-source/module-01.json');
export const basicWords02 = require('./basic-source/module-02.json');
export const basicWords03 = require('./basic-source/module-03.json');
export const basicWords04 = require('./basic-source/module-04.json');
