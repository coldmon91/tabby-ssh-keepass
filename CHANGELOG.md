# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Profile list: KeePass SSH entries appear as read-only profiles in a `KeePass` folder that mirrors the database groups, and follow changes to the `.kdbx` file.
- `npm run check-host-modules`: install, build and link fail when a local copy of a Tabby module such as `tabby-ssh` would silently disable the plugin.

### Fixed
- Live reload: changes are picked up after every save, including clients that replace the file, instead of only the first one.
- Database path: changing it in the settings takes effect immediately instead of after the cache expires.
- Source checkout linked into Tabby: password auto-fill registers with Tabby's own `tabby-ssh` instead of the copy in `node_modules`.

## [1.0.4] - 2026-07-20

### Fixed
- Export `KeePassService` from the package entry point so other Tabby plugins can integrate with it (previously only the `KeePassSSHModule` NgModule was exported).
- Add `kdbxweb` and `hash-wasm` back to the package manifest — they were dropped from `dependencies` in 1.0.2 without being added anywhere else, which made the published `dist/index.js` work only because it happened to be built on a machine where they were present. A clean checkout could not build or run correctly.
  - `kdbxweb` → `devDependencies` (plain `require()`, bundled into `dist/index.js` by webpack; not needed at runtime).
  - `hash-wasm` → `dependencies` (loaded via `eval('require')('hash-wasm')` to deliberately avoid bundling; must be a real installed package for the argon2/KDBX4 code path to work at runtime).

## [1.0.0] - 2026-06-25

### Added
- Initial release.
- Automatic SSH password fill via KeePass — matches entries by `ssh://host:port` URL field.
- Automatic TOTP generation and fill for keyboard-interactive MFA prompts (Google Authenticator, etc.).
- Full auto-submit: both password and TOTP panels are submitted without user interaction.
- Master password stored securely in the OS keychain (macOS Keychain / libsecret / Windows Credential Manager) via `keytar` — never written to disk in plaintext.
- KDBX4 support via `hash-wasm` (argon2) + `kdbxweb`.
- Live database reload: `fs.watch` detects `.kdbx` file changes and clears the cache automatically — no Tabby restart needed.
- Entry selector: when multiple KeePass entries share the same URL, Tabby's built-in selector UI is shown to let the user choose.
- Settings tab: configure `.kdbx` file path, master password, and cache TTL from Tabby Settings.
