#!/usr/bin/env node
/** Prepare the single-Root preload set and preserve URLs used by older projects. */
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {mirrorExtensions, readRules} from './preload-mirror.mjs';

const guiRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const {values} = parseArgs({options: {out: {type: 'string'}}});
const editorDir = path.resolve(values.out || path.join(guiRoot, 'build'));
const preloadDir = path.join(editorDir, 'preload');
const urls = readRules(path.join(guiRoot, 'scripts/preload-rules.json'));
const manifest = await mirrorExtensions({
    urls,
    outDir: preloadDir,
    name: 'root-single',
    originTimeout: 5000
});
if (manifest.extensions.length !== urls.length) {
    throw new Error(`Expected ${urls.length} preloaded extensions, got ${manifest.extensions.length}`);
}

const legacyNames = new Map([
    ['https://microbit-more.github.io/dist/microbitMore.mjs', 'microbitMore.mjs'],
    ['https://raw.githubusercontent.com/naominix/xcx-irobot-root/8696167/dist/irobotRoot.mjs', 'irobotRoot.mjs'],
    ['https://tfabworks.github.io/xcx-g2s/dist/g2s.mjs', 'g2s.mjs']
]);
const legacyDir = path.join(editorDir, 'static/preloaded-extensions');
await fs.mkdir(legacyDir, {recursive: true});
for (const record of manifest.extensions) {
    const name = legacyNames.get(record.url);
    if (!name) throw new Error(`Unexpected preload URL: ${record.url}`);
    const mirrorRelative = `../../preload/${record.module || record.entry}`;
    await fs.writeFile(path.join(legacyDir, name), `export * from ${JSON.stringify(mirrorRelative)};\n`);
    record.aliases = [
        `https://naominix.github.io/xcratch-irobot-root/editor/static/preloaded-extensions/${name}`,
        `https://root-xcratch-single.irobotroot.workers.dev/editor/static/preloaded-extensions/${name}`
    ];
    if (name === 'irobotRoot.mjs') {
        record.aliases.push('https://naominix.github.io/xcx-irobot-root/irobotRoot.mjs');
        // Early distributed examples used this URL, which is no longer served.
        record.aliases.push('https://naominix.github.io/xcx-irobot-root/dist/irobotRoot.mjs');
    }
    manifest.files.push(`../static/preloaded-extensions/${name}`);
}
await fs.writeFile(path.join(preloadDir, 'preload.json'), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Single-Root preload and legacy URLs prepared in ${editorDir}`);
