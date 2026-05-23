#!/usr/bin/env node
/*
Generates PWA icons (192x192 and 512x512) from an SVG source.
Run: node scripts/generate-icons.js 
Requires: npm install --save-dev sharp
 */

const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const outputDir = path.join(__dirname, '..', 'public', 'icons');
if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

// Inline SVG — a blue plane icon on dark background
const SVG_ICON = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="96" fill="#0f172a"/>
  <rect width="512" height="512" rx="96" fill="#1e40af" opacity="0.3"/>
  <!-- Plane body -->
  <g transform="translate(256,256) rotate(-45) translate(-256,-256)">
    <!-- Fuselage -->
    <rect x="236" y="120" width="40" height="240" rx="20" fill="#3b82f6"/>
    <!-- Wings -->
    <ellipse cx="256" cy="240" rx="120" ry="28" fill="#60a5fa"/>
    <!-- Tail -->
    <ellipse cx="256" cy="330" rx="60" ry="16" fill="#60a5fa"/>
    <!-- Nose -->
    <ellipse cx="256" cy="128" rx="18" ry="24" fill="#93c5fd"/>
  </g>
</svg>
`;

async function generate() {
  const svgBuffer = Buffer.from(SVG_ICON);

  for (const size of [192, 512]) {
    await sharp(svgBuffer)
      .resize(size, size)
      .png()
      .toFile(path.join(outputDir, `icon-${size}.png`));
    console.log(`✅ Generated icon-${size}.png`);
  }

  console.log('\nIcons saved to public/icons/');
  console.log('Add them to public/manifest.json if not already done.');
}

generate().catch(console.error);
