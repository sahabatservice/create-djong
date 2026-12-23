# create-djong

[![npm](https://img.shields.io/npm/v/create-djong?style=flat-square&color=CB3837)](https://www.npmjs.com/package/create-djong)

Zero-dependency universal project scaffolder CLI for all 7 Djong Ecosystem languages.

Requires Node.js >= 22. Available on [npm](https://www.npmjs.com/package/create-djong) — no repository cloning required.

## Supported Languages

| Key | Ecosystem | Starter Stack |
| --- | --- | --- |
| `js` | DjongJS | Node.js >= 22 ESM HTTP server (`node:http`) |
| `py` | DjongPy | Python 3.12+ standard library HTTP server (`http.server`) |
| `php` | DjongPHP | PHP 8.3+ built-in server router (`public/index.php`) |
| `net` | DjongNET | .NET 9 C# `HttpListener` server (`Program.cs`) |
| `go` | DjongGo | Go 1.23+ standard library HTTP server (`net/http`) |
| `rs` | DjongRS | Rust standard library HTTP server (`std::net::TcpListener`) |
| `djong` | DjongLang | Native DjongLang starter project (`src/main.dj`) |

## Usage

Run directly via `npx` from npm (no `git clone` required):

```bash
npx create-djong js my-app
```

General syntax:

```bash
npx create-djong <lang> <dir> [options]
```

Or run locally from source with Node.js:

```bash
node bin/create-djong.js <lang> <dir> [options]
```

### Options

- `--help`, `-h`: Show usage instructions and exit.
- `--list`, `-l`: List all supported Djong Ecosystem languages and exit.
- `--docker`: Include a `Dockerfile` in the generated project (enabled by default).
- `--no-docker` / `--docker=false`: Skip generating a `Dockerfile`.

### Examples

```bash
npx create-djong js my-js-app
npx create-djong py my-py-app
npx create-djong go my-go-service --no-docker
npx create-djong --list
```

## Programmatic API

```js
import { scaffoldProject } from 'create-djong';

const result = scaffoldProject('js', './my-app', { docker: true });
console.log(result.files);
```

## Testing

```bash
npm test
```

## License

MIT License. Copyright (c) 2026 sahabatservice.
