'use strict';
// Encode the generated, unmodified masters for the offline package. Preserve their native dimensions.
require('./browser-runtime.cjs');
const { chromium } = require('./node_modules/playwright');
const fs = require('node:fs');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage();
    for (const name of ['forest', 'ice', 'volcanic', 'gas']) {
      const source = path.resolve(__dirname, '../assets/src/prisma/prisma-' + name + '.png');
      const output = path.resolve(__dirname, '../assets/prisma-' + name + '.webp');
      const result = await page.evaluate(async data => {
        const image = new Image(); image.src = data; await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
        canvas.getContext('2d').drawImage(image, 0, 0);
        return { data: canvas.toDataURL('image/webp', .94), width: canvas.width, height: canvas.height };
      }, 'data:image/png;base64,' + fs.readFileSync(source).toString('base64'));
      if (!result.data.startsWith('data:image/webp;')) throw Error('WebP encoding unavailable');
      fs.writeFileSync(output, Buffer.from(result.data.split(',')[1], 'base64'));
      console.log(name, result.width + 'x' + result.height, fs.statSync(output).size + ' bytes');
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
