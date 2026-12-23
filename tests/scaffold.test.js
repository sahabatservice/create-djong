import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  SUPPORTED_LANGUAGES,
  scaffoldProject,
  parseArgs
} from '../bin/create-djong.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BIN_PATH = path.resolve(__dirname, '..', 'bin', 'create-djong.js');

/**
 * Expected files for each of the 7 Djong Ecosystem languages (with docker enabled).
 * @type {Record<string, string[]>}
 */
const EXPECTED_FILES = {
  js: ['package.json', 'src/server.js', 'Dockerfile', '.gitignore', 'README.md'],
  py: ['pyproject.toml', 'app.py', 'Dockerfile', '.gitignore', 'README.md'],
  php: ['composer.json', 'public/index.php', 'Dockerfile', '.gitignore', 'README.md'],
  net: ['App.csproj', 'Program.cs', 'Dockerfile', '.gitignore', 'README.md'],
  go: ['go.mod', 'main.go', 'Dockerfile', '.gitignore', 'README.md'],
  rs: ['Cargo.toml', 'src/main.rs', 'Dockerfile', '.gitignore', 'README.md'],
  djong: ['djong.json', 'src/main.dj', 'Dockerfile', '.gitignore', 'README.md']
};

describe('create-djong scaffolder', () => {
  /** @type {string[]} */
  const tempDirs = [];

  /**
   * Create a tracked temporary directory for test isolation.
   *
   * @param {string} prefix
   * @returns {string}
   */
  function makeTempDir(prefix) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), `create-djong-${prefix}-`));
    tempDirs.push(dir);
    return dir;
  }

  after(() => {
    for (const dir of tempDirs) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('registers all 7 Djong Ecosystem languages', () => {
    const keys = Object.keys(SUPPORTED_LANGUAGES).sort();
    assert.deepEqual(keys, ['djong', 'go', 'js', 'net', 'php', 'py', 'rs']);
  });

  for (const [lang, expectedFiles] of Object.entries(EXPECTED_FILES)) {
    it(`scaffolds ${lang} project with all expected non-empty files`, () => {
      const targetDir = path.join(makeTempDir(lang), `demo-${lang}`);
      const result = scaffoldProject(lang, targetDir);

      assert.equal(result.lang, lang);
      assert.equal(result.targetDir, path.resolve(targetDir));
      assert.deepEqual([...result.files].sort(), [...expectedFiles].sort());

      for (const relPath of expectedFiles) {
        const fullPath = path.join(targetDir, relPath);
        assert.ok(fs.existsSync(fullPath), `Expected file to exist: ${relPath}`);
        const content = fs.readFileSync(fullPath, 'utf8');
        assert.ok(content.trim().length > 0, `Expected file to be non-empty: ${relPath}`);
      }
    });
  }

  it('omits Dockerfile when docker option is false', () => {
    const targetDir = path.join(makeTempDir('no-docker'), 'app-nodocker');
    const result = scaffoldProject('go', targetDir, { docker: false });

    assert.ok(!result.files.includes('Dockerfile'));
    assert.equal(fs.existsSync(path.join(targetDir, 'Dockerfile')), false);
    assert.equal(fs.existsSync(path.join(targetDir, 'main.go')), true);
  });

  it('throws an error for an unsupported language', () => {
    const targetDir = path.join(makeTempDir('invalid'), 'bad-app');
    assert.throws(
      () => scaffoldProject('cobol', targetDir),
      /Unsupported language/
    );
  });

  it('parses CLI flags correctly', () => {
    assert.deepEqual(parseArgs(['--help']), {
      help: true,
      list: false,
      docker: true,
      positional: []
    });
    assert.deepEqual(parseArgs(['--list']), {
      help: false,
      list: true,
      docker: true,
      positional: []
    });
    assert.deepEqual(parseArgs(['rs', 'my-crate', '--no-docker']), {
      help: false,
      list: false,
      docker: false,
      positional: ['rs', 'my-crate']
    });
    assert.deepEqual(parseArgs(['js', 'my-app', '--docker']), {
      help: false,
      list: false,
      docker: true,
      positional: ['js', 'my-app']
    });
  });

  it('supports CLI --help, --list, and scaffolding via executable', () => {
    const helpOut = execFileSync(process.execPath, [BIN_PATH, '--help'], {
      encoding: 'utf8'
    });
    assert.match(helpOut, /Usage: create-djong <lang> <dir>/);

    const listOut = execFileSync(process.execPath, [BIN_PATH, '--list'], {
      encoding: 'utf8'
    });
    for (const lang of Object.keys(EXPECTED_FILES)) {
      assert.match(listOut, new RegExp(`\\b${lang}\\b`));
    }

    const cliDir = path.join(makeTempDir('cli'), 'cli-js-app');
    const scaffoldOut = execFileSync(process.execPath, [BIN_PATH, 'js', cliDir], {
      encoding: 'utf8'
    });
    assert.match(scaffoldOut, /Scaffolded DjongJS project/);
    assert.equal(fs.existsSync(path.join(cliDir, 'src/server.js')), true);
    assert.equal(fs.existsSync(path.join(cliDir, 'Dockerfile')), true);
  });
});
