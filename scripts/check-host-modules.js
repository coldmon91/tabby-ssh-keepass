// Fails when node_modules holds a private copy of a module that only Tabby may supply.
// Tabby injects PROVIDED_BY_TABBY itself, so local copies of those are harmless. Any other
// external resolves through node_modules first: with a local copy the plugin registers its
// services on classes Tabby never uses, and it silently does nothing.
const fs = require('fs')
const path = require('path')

const PROJECT_ROOT = path.join(__dirname, '..')
const PROVIDED_BY_TABBY = new Set([
    'electron',
    'tabby-core',
    'tabby-settings',
    '@angular/core',
    '@angular/common',
    '@angular/forms',
    '@ng-bootstrap/ng-bootstrap',
])

function assertNoPrivateHostModules (externals) {
    const copies = Object.keys(externals)
        .filter(name => !PROVIDED_BY_TABBY.has(name))
        .filter(name => fs.existsSync(path.join(PROJECT_ROOT, 'node_modules', name)))
    if (copies.length === 0) return
    throw new Error(
        `Local copies shadow Tabby's own modules: ${copies.join(', ')}\n` +
        'The plugin would load but have no effect in Tabby.\n' +
        `Fix: npm uninstall --save-dev ${copies.join(' ')} (keep them in peerDependencies; types live in src/typings)`,
    )
}

module.exports = { assertNoPrivateHostModules }

if (require.main === module) {
    try {
        assertNoPrivateHostModules(require('../webpack.config.js').externals)
    } catch (e) {
        console.error(e.message)
        process.exit(1)
    }
}
