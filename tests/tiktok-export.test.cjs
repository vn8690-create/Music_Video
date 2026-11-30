const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const exporter = fs.readFileSync(path.join(root, 'tiktok-export.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

test('5.10 uses manual canvas frame requests, not browser auto-sampling', () => {
  assert.match(html, /NVSTikTokExport\.capture\(cv,30\)/);
  assert.match(exporter, /canvas\.captureStream\(0\)/);
  assert.match(exporter, /requestFrame\(\)/);
  assert.doesNotMatch(html, /cv\.captureStream\(30\)/);
});

test('5.10 keeps recording frames on the audio clock and targets 30 fps', () => {
  assert.match(exporter, /TARGET_FPS=30/);
  assert.match(exporter, /window\.currentTime\(\)/);
  assert.match(exporter, /nextBoundary/);
  assert.match(exporter, /r\.exportTimer=setTimeout\(step,delay\)/);
  assert.match(exporter, /existing resumeExport\(\) already calls tick\(\)/);
  assert.doesNotMatch(exporter, /window\.resumeExport\s*=/);
});

test('5.10 loads the export scheduler after the existing studio code', () => {
  assert.match(html, /tiktok-export\.js\?v=5\.10/);
  assert.match(html, /V5\.10 · TIKTOK SMOOTH EXPORT/);
});
