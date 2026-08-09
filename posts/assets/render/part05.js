// Renders the Part 5 assets. Run from posts/assets:  node render/part05.js
const sharp = require('sharp');

const jobs = [
  ['heropart5.svg',        'heropart5.png',        2400], // landscape 1200x627 -> link preview / article cover / audio wrap
  ['heropart5-mobile.svg', 'heropart5-mobile.png', 2160], // portrait 1080x1350 @2x for crisp downscale on feed
  ['architecture-part05.svg', 'architecture-part05.png', 2800], // full map, tap-to-zoom
];

(async () => {
  for (const [svg, png, w] of jobs) {
    await sharp(svg, { density: 300 }).resize({ width: w }).png().toFile(png);
    const m = await sharp(png).metadata();
    console.log('wrote', png, `${m.width}x${m.height}`);
  }
})();
