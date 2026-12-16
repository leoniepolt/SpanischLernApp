import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const rootDir = process.cwd();
const tmpCompiledDir = path.join(rootDir, '.expo', 'audio-gen-tmp');
const outAudioDir = path.join(rootDir, 'public', 'audio');
const hashesFile = path.join(rootDir, 'src', 'data', 'audioHashes.ts');

function normalizeAudioText(text) {
  return text.trim().replace(/\s+/g, ' ');
}

function hashAudioText(text) {
  const normalized = normalizeAudioText(text);
  let hash = 0x811c9dc5;
  for (let i = 0; i < normalized.length; i += 1) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `es_${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

function compileCurriculumToTmp() {
  fs.rmSync(tmpCompiledDir, { recursive: true, force: true });
  const tscBin = path.join(rootDir, 'node_modules', 'typescript', 'bin', 'tsc');
  execFileSync(
    process.execPath,
    [
      tscBin,
      path.join(rootDir, 'src', 'data', 'curriculum.ts'),
      '--ignoreConfig',
      '--ignoreDeprecations',
      '6.0',
      '--outDir',
      tmpCompiledDir,
      '--module',
      'commonjs',
      '--moduleResolution',
      'node',
      '--target',
      'es2022',
      '--esModuleInterop',
      '--skipLibCheck',
    ],
    { stdio: 'inherit' }
  );
}

function collectSpanishStrings() {
  const curriculum = require(path.join(tmpCompiledDir, 'data', 'curriculum.js'));
  const strings = new Set();

  const add = (raw) => {
    if (!raw || typeof raw !== 'string') return;
    const norm = normalizeAudioText(raw);
    if (norm.length > 0) strings.add(norm);
  };

  for (const level of curriculum.LEVELS) {
    for (const vocab of level.vocab ?? []) {
      add(vocab.exampleEs);
      const cleanedWord = (vocab.es ?? '')
        .replace(/\([^)]*\)/g, '')
        .split('/')[0]
        .trim();
      add(cleanedWord);
    }
    for (const lesson of level.lessons ?? []) {
      for (const ex of lesson.exercises ?? []) {
        if (ex.type === 'cloze' && ex.sentenceEs) {
          add(ex.sentenceEs.replace('___', ex.correctAnswer));
        } else if (ex.sentenceEs) {
          add(ex.sentenceEs);
        }
        if (ex.type === 'pronounce') {
          add(ex.correctAnswer);
        }
      }
    }
    if (level.dialogue) {
      for (const turn of level.dialogue.turns ?? []) {
        add(turn.textEs);
        for (const chip of turn.suggestionChips ?? []) {
          add(chip);
        }
      }
    }
    for (const tip of level.grammarTips ?? []) {
      for (const ex of tip.examples ?? []) {
        add(ex.es);
      }
    }
    for (const eq of level.examQuestions ?? []) {
      if (eq.type === 'cloze' && eq.sentenceEs) {
        add(eq.sentenceEs.replace('___', eq.correctAnswer));
      } else if (eq.sentenceEs) {
        add(eq.sentenceEs);
      }
    }
  }

  return Array.from(strings);
}

function splitTextForTts(text, maxLen = 175) {
  if (text.length <= maxLen) return [text];
  const parts = [];
  let remaining = text;
  while (remaining.length > maxLen) {
    let splitIdx = remaining.lastIndexOf(' ', maxLen);
    if (splitIdx <= 0) splitIdx = maxLen;
    parts.push(remaining.slice(0, splitIdx).trim());
    remaining = remaining.slice(splitIdx).trim();
  }
  if (remaining) parts.push(remaining);
  return parts;
}

async function fetchSpanishMp3(text, attempt = 1) {
  const chunks = splitTextForTts(text);
  const buffers = [];

  for (const chunk of chunks) {
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=es-ES&client=tw-ob&q=${encodeURIComponent(chunk)}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
        Referer: 'https://translate.google.com/',
      },
    });
    if (!res.ok) {
      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, 400 * attempt));
        return fetchSpanishMp3(text, attempt + 1);
      }
      throw new Error(`HTTP ${res.status} for "${chunk}"`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 300) {
      throw new Error(`Empty audio (${buf.length} bytes) for "${chunk}"`);
    }
    buffers.push(buf);
  }

  return Buffer.concat(buffers);
}

async function main() {
  compileCurriculumToTmp();
  const texts = collectSpanishStrings();
  fs.rmSync(tmpCompiledDir, { recursive: true, force: true });

  fs.mkdirSync(outAudioDir, { recursive: true });
  console.log(`Found ${texts.length} unique Spanish phrases.`);

  const generatedHashes = new Set();
  const queue = texts.map((text) => ({ text, hash: hashAudioText(text) }));
  let downloaded = 0;
  let skipped = 0;
  let failed = 0;

  const CONCURRENCY = 4;
  let cursor = 0;

  async function worker() {
    while (cursor < queue.length) {
      const idx = cursor++;
      const item = queue[idx];
      const filePath = path.join(outAudioDir, `${item.hash}.mp3`);

      if (fs.existsSync(filePath) && fs.statSync(filePath).size > 500) {
        generatedHashes.add(item.hash);
        skipped += 1;
        continue;
      }

      try {
        const mp3 = await fetchSpanishMp3(item.text);
        fs.writeFileSync(filePath, mp3);
        generatedHashes.add(item.hash);
        downloaded += 1;
      } catch (err) {
        failed += 1;
        console.warn(`Failed [${item.hash}] "${item.text}": ${err.message}`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  const sortedHashes = Array.from(generatedHashes).sort();
  const tsContent = `// Auto-generated by scripts/generate-audio.mjs — do not edit by hand
export const AVAILABLE_AUDIO_HASHES = new Set<string>([
${sortedHashes.map((h) => `  '${h}',`).join('\n')}
]);
`;
  fs.writeFileSync(hashesFile, tsContent, 'utf8');

  let totalBytes = 0;
  for (const h of sortedHashes) {
    const p = path.join(outAudioDir, `${h}.mp3`);
    if (fs.existsSync(p)) totalBytes += fs.statSync(p).size;
  }

  console.log(
    `Audio summary: ${sortedHashes.length} ready (${downloaded} downloaded, ${skipped} cached, ${failed} failed), total ${(totalBytes / 1024 / 1024).toFixed(2)} MB`
  );
  if (sortedHashes.length === 0) {
    process.exitCode = 1;
  }
}

main();
