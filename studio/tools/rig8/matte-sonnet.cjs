// Register only Sonnet. Remove the table edge outside the hair and sleeves.
'use strict';
const [source, dest] = process.argv.slice(2);
if (!source) throw Error('Expected Sonnet PNG [new output directory]');
require('./matte-portrait.cjs')({
  source,
  dest,
  name: 'Sonnet',
  expected: 'edf9e83166e39416605e9c8e12287cd3a6d23fee2f1fed51018c27253ad74ac5',
  holes: new Set([320746, 566516, 596451, 857198, 1183818]),
  outsideLine: (x, y) =>
    (x < 50 || x > 1019 || (x >= 58 && x < 76)) &&
    Math.abs(y - (x < 100 ? 1237 - 0.184 * x : 1011 - 0.19 * (x - 1020))) < 5,
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
