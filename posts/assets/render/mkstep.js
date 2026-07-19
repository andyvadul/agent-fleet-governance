const fs = require('fs');
const sharp = require('sharp');
const base = fs.readFileSync('architecture.svg','utf8');

function make(name, caption, holes) {
  const blackRects = holes.map(h => `<rect x="${h[0]}" y="${h[1]}" width="${h[2]}" height="${h[3]}" rx="16" fill="#000"/>`).join('\n    ');
  const overlay = `
  <mask id="dimMask">
    <rect x="0" y="0" width="1500" height="1080" fill="#fff"/>
    ${blackRects}
  </mask>
  <rect x="0" y="0" width="1500" height="1080" fill="#0A1120" opacity="0.74" mask="url(#dimMask)"/>
  <text x="1456" y="52" text-anchor="end" fill="#FBBF24" font-size="15" font-weight="700" opacity="0.92" font-family="Helvetica, Arial, sans-serif" letter-spacing="0.5">${caption}</text>
</svg>`;
  const svg = base.replace('</svg>', overlay);
  fs.writeFileSync(name + '.svg', svg);
  return sharp(name + '.svg', { density: 300 }).resize({ width: 2800 }).png().toFile(name + '.png').then(()=>console.log('wrote', name+'.png'));
}

(async () => {
  await make('architecture_w2', 'STEP 1 OF 6 · THE AGENT FLEET', [
    [0,0,1500,100],
    [40,186,1420,140],
  ]);
  await make('architecture_w3', 'STEP 2 OF 6 · ROUTING IS A SAFETY DECISION', [
    [0,0,1500,100],
    [40,648,696,182],      // model portfolio panel
    [554,516,392,44],      // AI-LLM lane pill
    [1013,398,428,196],    // runtime eval box
    [500,598,360,56],      // AI-LLM lane arrow
  ]);
})();
