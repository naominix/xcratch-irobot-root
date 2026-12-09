/* eslint-disable no-console */
const {readdirSync} = require('fs');
const path = require('path');
const {spawnSync} = require('child_process');

const sourceRoot = path.resolve(__dirname, '../src');
const unsupportedFile = path.join(sourceRoot, 'extension-support/extension-manager.js');
const files = [];

const collect = directory => {
    for (const entry of readdirSync(directory, {withFileTypes: true})) {
        const file = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            collect(file);
        } else if (entry.isFile() && file.endsWith('.js') && file !== unsupportedFile) {
            files.push(file);
        }
    }
};

collect(sourceRoot);

// format-message-cli 6.2.4 uses ESLint 6 with ecmaVersion 2019 and cannot parse
// dynamic import() in extension-manager.js. The regular ESLint pass still covers it.
const cli = require.resolve('format-message-cli/format-message');
const result = spawnSync(process.execPath, [cli, 'lint', ...files], {stdio: 'inherit'});
if (result.error) throw result.error;
process.exit(result.status === null ? 1 : result.status);
