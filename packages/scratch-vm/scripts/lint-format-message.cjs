/* global __dirname, process */
const {readdirSync} = require('fs');
const path = require('path');
const {spawnSync} = require('child_process');

const sourceRoot = path.resolve(__dirname, '../src');
const legacyParserExcluded = new Set([
    'extension-support/extension-manager.js', // dynamic import()
    'virtual-machine.js', // optional chaining
    'extensions/scratch3_posenet2scratch/index.js',
    'extensions/scratch3_scratch2maqueen/index.js',
    'extensions/scratch3_speech2scratch/index.js',
    'extensions/scratch3_tm2scratch/index.js',
    'extensions/scratch3_tmpose2scratch/index.js'
]);
const files = [];

const collect = directory => {
    for (const entry of readdirSync(directory, {withFileTypes: true})) {
        const file = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            collect(file);
        } else if (entry.isFile() && file.endsWith('.js') &&
            !legacyParserExcluded.has(path.relative(sourceRoot, file))) {
            files.push(file);
        }
    }
};

collect(sourceRoot);

// format-message-cli 6.2.4 uses ESLint 6 with ecmaVersion 2019. The excluded
// files use newer syntax or vendored directives it cannot parse. Regular ESLint
// still covers every file.
const cli = require.resolve('format-message-cli/format-message');
const result = spawnSync(process.execPath, [cli, 'lint', ...files], {stdio: 'inherit'});
if (result.error) throw result.error;
process.exit(result.status === null ? 1 : result.status);
