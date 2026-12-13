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
    ['https://tfabworks.github.io/xcx-g2s/dist/g2s.mjs', 'g2s.mjs']
]);
// Root is pinned to a commit in preload-rules.json; the pin changes without
// changing the legacy URL that older projects use.
const rootModuleURL = /^https:\/\/raw\.githubusercontent\.com\/naominix\/xcx-irobot-root\/[^/]+\/dist\/irobotRoot\.mjs$/;
const legacyDir = path.join(editorDir, 'static/preloaded-extensions');
await fs.mkdir(legacyDir, {recursive: true});
for (const record of manifest.extensions) {
    const isMicrobitMore = /^https:\/\/raw\.githubusercontent\.com\/microbit-more\/microbit-more\.github\.io\/[a-f0-9]{40}\/dist\/microbitMore\.mjs$/.test(record.url);
    const name = isMicrobitMore ? 'microbitMore.mjs' :
        rootModuleURL.test(record.url) ? 'irobotRoot.mjs' : legacyNames.get(record.url);
    // Extensions without a legacy URL still belong in the preload manifest.
    if (!name) continue;
    const mirrorRelative = `../../preload/${record.module || record.entry}`;
    await fs.writeFile(path.join(legacyDir, name), `export * from ${JSON.stringify(mirrorRelative)};\n`);
    record.aliases = [
        `https://naominix.github.io/xcratch-irobot-root/editor/static/preloaded-extensions/${name}`,
        `https://root-xcratch-single.irobotroot.workers.dev/editor/static/preloaded-extensions/${name}`,
        `https://root-xcratch-next.irobotroot.workers.dev/static/preloaded-extensions/${name}`
    ];
    if (isMicrobitMore) record.aliases.push('https://microbit-more.github.io/dist/microbitMore.mjs');
    if (name === 'irobotRoot.mjs') {
        record.aliases.push('https://naominix.github.io/xcx-irobot-root/irobotRoot.mjs');
        // Early distributed examples used this URL, which is no longer served.
        record.aliases.push('https://naominix.github.io/xcx-irobot-root/dist/irobotRoot.mjs');
    }
    manifest.files.push(`../static/preloaded-extensions/${name}`);
}
await fs.writeFile(path.join(preloadDir, 'preload.json'), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Single-Root preload and legacy URLs prepared in ${editorDir}`);
