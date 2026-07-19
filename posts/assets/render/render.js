const sharp = require('sharp');
(async () => {
  for (const [svg, png, w] of [['hero.svg','hero.png',2400],['architecture.svg','architecture.png',2800]]) {
    await sharp(svg, { density: 300 }).resize({ width: w }).png().toFile(png);
    console.log('wrote', png);
  }
})();
