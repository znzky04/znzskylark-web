// Keep all earlier portrait hashes and hole locations.
'use strict';
const [source, dest] = process.argv.slice(2);
if (!source) throw Error('Expected Fugue PNG [new output directory]');
require('./matte-portrait.cjs')({
  source,
  dest,
  name: 'Fugue',
  expected: 'e0ece10fc12600dbab0f66ece7a488a765d9f9366f21792642c75e4354eef62b',
  holes: new Set([
    81260, 172736, 182041, 263049, 284701, 315837, 346832, 382658, 410477, 416396, 416411, 431714, 498548,
    502475, 507907, 517677, 521968, 539310, 560603, 611190, 637798, 641618, 694282, 755181, 759178, 769344,
    772648, 773426, 792142, 839857, 856338, 869244, 895500, 903966, 1017054, 1049697, 1075142, 1184145,
    1190677,
  ]),
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
