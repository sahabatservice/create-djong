#!/usr/bin/env node

/**
 * create-djong — Zero-dependency universal project scaffolder CLI
 * for all 7 Djong Ecosystem languages (js, py, php, net, go, rs, djong).
 *
 * Requires Node.js >= 22.
 */

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

/**
 * @typedef {Object} LanguageMeta
 * @property {string} id - CLI language identifier.
 * @property {string} name - Display name in the Djong Ecosystem.
 * @property {string} description - Short description of the generated starter.
 */

/**
 * @typedef {Object} ScaffoldOptions
 * @property {boolean} [docker=true] - Whether to include a Dockerfile.
 */

/**
 * @typedef {Object} ScaffoldResult
 * @property {string} lang - Normalized language key.
 * @property {string} targetDir - Absolute path to the scaffolded directory.
 * @property {string[]} files - Relative POSIX paths of all generated files.
 */

/**
 * Metadata for all supported Djong Ecosystem languages.
 * @type {Readonly<Record<string, LanguageMeta>>}
 */
export const SUPPORTED_LANGUAGES = Object.freeze({
  js: Object.freeze({
    id: 'js',
    name: 'DjongJS',
    description: 'Zero-dependency Node.js >= 22 ESM HTTP server'
  }),
  py: Object.freeze({
    id: 'py',
    name: 'DjongPy',
    description: 'Zero-dependency Python 3.12+ standard library HTTP server'
  }),
  php: Object.freeze({
    id: 'php',
    name: 'DjongPHP',
    description: 'Zero-dependency PHP 8.3+ built-in server router'
  }),
  net: Object.freeze({
    id: 'net',
    name: 'DjongNET',
    description: 'Zero-dependency .NET 9 C# HttpListener server'
  }),
  go: Object.freeze({
    id: 'go',
    name: 'DjongGo',
    description: 'Zero-dependency Go 1.23+ net/http server'
  }),
  rs: Object.freeze({
    id: 'rs',
    name: 'DjongRS',
    description: 'Zero-dependency Rust std::net::TcpListener HTTP server'
  }),
  djong: Object.freeze({
    id: 'djong',
    name: 'DjongLang',
    description: 'Native DjongLang zero-dependency starter project'
  })
});

/**
 * Sanitize a directory basename into a safe lowercase package/module identifier.
 *
 * @param {string} rawName - Raw directory name.
 * @returns {string} Sanitized identifier.
 */
function sanitizeProjectName(rawName) {
  const cleaned = String(rawName || 'djong-app')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'djong-app';
}

/**
 * Sanitize a project name into a valid Rust crate name (alphanumeric + underscore/hyphen, starts with letter).
 *
 * @param {string} rawName - Raw directory name.
 * @returns {string} Valid crate name.
 */
function sanitizeCrateName(rawName) {
  const base = sanitizeProjectName(rawName).replace(/-/g, '_');
  return /^[a-z]/.test(base) ? base : `djong_${base}`;
}

/**
 * Build the file map for a given language and project name.
 *
 * @param {string} lang - Validated language key.
 * @param {string} projectName - Sanitized project name.
 * @param {boolean} includeDocker - Whether to include Dockerfile.
 * @returns {Record<string, string>} Map of relative file paths to file contents.
 */
function buildTemplates(lang, projectName, includeDocker) {
  /** @type {Record<string, string>} */
  const files = {};

  switch (lang) {
    case 'js': {
      files['package.json'] = `${JSON.stringify(
        {
          name: projectName,
          version: '0.1.0',
          type: 'module',
          engines: { node: '>=22.0.0' },
          scripts: {
            start: 'node src/server.js',
            test: 'node --test'
          },
          dependencies: {}
        },
        null,
        2
      )}\n`;

      files['src/server.js'] = `import http from 'node:http';
import process from 'node:process';

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

/**
 * Send a JSON response with the given HTTP status code.
 *
 * @param {http.ServerResponse} res
 * @param {number} statusCode
 * @param {unknown} payload
 */
function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body)
  });
  res.end(body);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', \`http://\${req.headers.host || 'localhost'}\`);

  if (req.method === 'GET' && url.pathname === '/health') {
    sendJson(res, 200, { status: 'ok', service: '${projectName}', runtime: 'djong-js' });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/') {
    sendJson(res, 200, { message: 'Hello from ${projectName} (DjongJS)' });
    return;
  }

  sendJson(res, 404, { error: 'Not Found' });
});

server.listen(PORT, HOST, () => {
  console.log(\`${projectName} listening on http://\${HOST}:\${PORT}\`);
});
`;

      if (includeDocker) {
        files['Dockerfile'] = `FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY src ./src
ENV PORT=3000
EXPOSE 3000
CMD ["node", "src/server.js"]
`;
      }

      files['.gitignore'] = `node_modules/
.env
*.log
coverage/
`;

      files['README.md'] = `# ${projectName}

Zero-dependency DjongJS starter project (Node.js >= 22).

## Run

\`\`\`bash
npm start
\`\`\`

## Endpoints

- \`GET /\` - Welcome payload
- \`GET /health\` - Health check
`;
      break;
    }

    case 'py': {
      files['pyproject.toml'] = `[project]
name = "${projectName}"
version = "0.1.0"
description = "Zero-dependency DjongPy starter project"
requires-python = ">=3.12"
dependencies = []
`;

      files['app.py'] = `"""Zero-dependency DjongPy HTTP server using Python standard library."""

from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os


PORT = int(os.environ.get("PORT", "8000"))
HOST = os.environ.get("HOST", "0.0.0.0")


class DjongHandler(BaseHTTPRequestHandler):
    """Minimal JSON HTTP request handler."""

    def _send_json(self, status_code: int, payload: dict) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:  # noqa: N802
        if self.path == "/health":
            self._send_json(200, {"status": "ok", "service": "${projectName}", "runtime": "djong-py"})
            return
        if self.path == "/":
            self._send_json(200, {"message": "Hello from ${projectName} (DjongPy)"})
            return
        self._send_json(404, {"error": "Not Found"})


def main() -> None:
    server = ThreadingHTTPServer((HOST, PORT), DjongHandler)
    print(f"${projectName} listening on http://{HOST}:{PORT}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
`;

      if (includeDocker) {
        files['Dockerfile'] = `FROM python:3.12-slim
WORKDIR /app
COPY pyproject.toml app.py ./
ENV PORT=8000
EXPOSE 8000
CMD ["python", "app.py"]
`;
      }

      files['.gitignore'] = `__pycache__/
*.py[cod]
.venv/
.env
`;

      files['README.md'] = `# ${projectName}

Zero-dependency DjongPy starter project (Python 3.12+).

## Run

\`\`\`bash
python app.py
\`\`\`

## Endpoints

- \`GET /\` - Welcome payload
- \`GET /health\` - Health check
`;
      break;
    }

    case 'php': {
      files['composer.json'] = `${JSON.stringify(
        {
          name: `djong/${projectName}`,
          description: 'Zero-dependency DjongPHP starter project',
          type: 'project',
          license: 'MIT',
          require: {
            php: '>=8.3'
          }
        },
        null,
        2
      )}\n`;

      files['public/index.php'] = `<?php

declare(strict_types=1);

/**
 * Zero-dependency DjongPHP starter router.
 */

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';

header('Content-Type: application/json; charset=utf-8');

if ($method === 'GET' && $uri === '/health') {
    http_response_code(200);
    echo json_encode([
        'status' => 'ok',
        'service' => '${projectName}',
        'runtime' => 'djong-php',
    ], JSON_THROW_ON_ERROR);
    exit;
}

if ($method === 'GET' && $uri === '/') {
    http_response_code(200);
    echo json_encode([
        'message' => 'Hello from ${projectName} (DjongPHP)',
    ], JSON_THROW_ON_ERROR);
    exit;
}

http_response_code(404);
echo json_encode(['error' => 'Not Found'], JSON_THROW_ON_ERROR);
`;

      if (includeDocker) {
        files['Dockerfile'] = `FROM php:8.3-cli-alpine
WORKDIR /app
COPY composer.json ./
COPY public ./public
ENV PORT=8080
EXPOSE 8080
CMD ["php", "-S", "0.0.0.0:8080", "-t", "public", "public/index.php"]
`;
      }

      files['.gitignore'] = `vendor/
.env
*.log
`;

      files['README.md'] = `# ${projectName}

Zero-dependency DjongPHP starter project (PHP 8.3+).

## Run

\`\`\`bash
php -S 0.0.0.0:8080 -t public public/index.php
\`\`\`

## Endpoints

- \`GET /\` - Welcome payload
- \`GET /health\` - Health check
`;
      break;
    }

    case 'net': {
      files['App.csproj'] = `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net9.0</TargetFramework>
    <AssemblyName>${projectName}</AssemblyName>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
  </PropertyGroup>
</Project>
`;

      files['Program.cs'] = `using System.Net;
using System.Text;
using System.Text.Json;

var port = Environment.GetEnvironmentVariable("PORT") ?? "5000";
var prefix = $"http://+:{port}/";

using var listener = new HttpListener();
listener.Prefixes.Add(prefix);
listener.Start();

Console.WriteLine("${projectName} listening on " + prefix);

while (true)
{
    var context = await listener.GetContextAsync();
    var req = context.Request;
    var res = context.Response;

    var path = req.Url?.AbsolutePath ?? "/";
    int statusCode;
    object payload;

    if (req.HttpMethod == "GET" && path == "/health")
    {
        statusCode = 200;
        payload = new { status = "ok", service = "${projectName}", runtime = "djong-net" };
    }
    else if (req.HttpMethod == "GET" && path == "/")
    {
        statusCode = 200;
        payload = new { message = "Hello from ${projectName} (DjongNET)" };
    }
    else
    {
        statusCode = 404;
        payload = new { error = "Not Found" };
    }

    var json = JsonSerializer.Serialize(payload);
    var bytes = Encoding.UTF8.GetBytes(json);

    res.StatusCode = statusCode;
    res.ContentType = "application/json; charset=utf-8";
    res.ContentLength64 = bytes.Length;
    await res.OutputStream.WriteAsync(bytes);
    res.Close();
}
`;

      if (includeDocker) {
        files['Dockerfile'] = `FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src
COPY App.csproj Program.cs ./
RUN dotnet publish App.csproj -c Release -o /out

FROM mcr.microsoft.com/dotnet/runtime:9.0
WORKDIR /app
COPY --from=build /out ./
ENV PORT=5000
EXPOSE 5000
ENTRYPOINT ["dotnet", "${projectName}.dll"]
`;
      }

      files['.gitignore'] = `bin/
obj/
.vs/
*.user
`;

      files['README.md'] = `# ${projectName}

Zero-dependency DjongNET starter project (.NET 9).

## Run

\`\`\`bash
dotnet run
\`\`\`

## Endpoints

- \`GET /\` - Welcome payload
- \`GET /health\` - Health check
`;
      break;
    }

    case 'go': {
      files['go.mod'] = `module ${projectName}

go 1.23
`;

      files['main.go'] = `package main

import (
	"encoding/json"
	"log"
	"net/http"
	"os"
)

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{
			"status":  "ok",
			"service": "${projectName}",
			"runtime": "djong-go",
		})
	})

	mux.HandleFunc("GET /", func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/" {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": "Not Found"})
			return
		}
		writeJSON(w, http.StatusOK, map[string]string{
			"message": "Hello from ${projectName} (DjongGo)",
		})
	})

	addr := ":" + port
	log.Printf("${projectName} listening on http://0.0.0.0%s", addr)
	if err := http.ListenAndServe(addr, mux); err != nil {
		log.Fatal(err)
	}
}
`;

      if (includeDocker) {
        files['Dockerfile'] = `FROM golang:1.23-alpine AS build
WORKDIR /src
COPY go.mod main.go ./
RUN CGO_ENABLED=0 go build -o /out/app .

FROM alpine:3.20
WORKDIR /app
COPY --from=build /out/app ./app
ENV PORT=8080
EXPOSE 8080
CMD ["./app"]
`;
      }

      files['.gitignore'] = `*.exe
*.out
${projectName}
.env
`;

      files['README.md'] = `# ${projectName}

Zero-dependency DjongGo starter project (Go 1.23+).

## Run

\`\`\`bash
go run .
\`\`\`

## Endpoints

- \`GET /\` - Welcome payload
- \`GET /health\` - Health check
`;
      break;
    }

    case 'rs': {
      const crateName = sanitizeCrateName(projectName);

      files['Cargo.toml'] = `[package]
name = "${crateName}"
version = "0.1.0"
edition = "2021"

[dependencies]
`;

      files['src/main.rs'] = `use std::env;
use std::io::{BufRead, BufReader, Write};
use std::net::{TcpListener, TcpStream};

fn handle_client(mut stream: TcpStream) {
    let mut reader = BufReader::new(&stream);
    let mut request_line = String::new();
    if reader.read_line(&mut request_line).is_err() {
        return;
    }

    let mut parts = request_line.split_whitespace();
    let method = parts.next().unwrap_or("");
    let path = parts.next().unwrap_or("/");

    let (status, body) = match (method, path) {
        ("GET", "/health") => (
            "200 OK",
            r#"{"status":"ok","service":"${projectName}","runtime":"djong-rs"}"#,
        ),
        ("GET", "/") => (
            "200 OK",
            r#"{"message":"Hello from ${projectName} (DjongRS)"}"#,
        ),
        _ => ("404 Not Found", r#"{"error":"Not Found"}"#),
    };

    let response = format!(
        "HTTP/1.1 {status}\\r\\nContent-Type: application/json; charset=utf-8\\r\\nContent-Length: {}\\r\\nConnection: close\\r\\n\\r\\n{body}",
        body.len()
    );
    let _ = stream.write_all(response.as_bytes());
    let _ = stream.flush();
}

fn main() {
    let port = env::var("PORT").unwrap_or_else(|_| "8080".to_string());
    let addr = format!("0.0.0.0:{port}");
    let listener = TcpListener::bind(&addr).expect("failed to bind TCP listener");
    println!("${projectName} listening on http://{addr}");

    for stream in listener.incoming().flatten() {
        handle_client(stream);
    }
}
`;

      if (includeDocker) {
        files['Dockerfile'] = `FROM rust:1.82-alpine AS build
RUN apk add --no-cache musl-dev
WORKDIR /src
COPY Cargo.toml ./
COPY src ./src
RUN cargo build --release

FROM alpine:3.20
WORKDIR /app
COPY --from=build /src/target/release/${crateName} ./app
ENV PORT=8080
EXPOSE 8080
CMD ["./app"]
`;
      }

      files['.gitignore'] = `target/
Cargo.lock
.env
`;

      files['README.md'] = `# ${projectName}

Zero-dependency DjongRS starter project (Rust standard library).

## Run

\`\`\`bash
cargo run
\`\`\`

## Endpoints

- \`GET /\` - Welcome payload
- \`GET /health\` - Health check
`;
      break;
    }

    case 'djong': {
      files['djong.json'] = `${JSON.stringify(
        {
          name: projectName,
          version: '0.1.0',
          entry: 'src/main.dj',
          runtime: 'djong-lang',
          dependencies: {}
        },
        null,
        2
      )}\n`;

      files['src/main.dj'] = `// Zero-dependency DjongLang starter program
// Entry point for ${projectName}

fn greet(service) {
  return "Hello from " + service + " (DjongLang)";
}

fn main() {
  let service = "${projectName}";
  print(greet(service));
}

main();
`;

      if (includeDocker) {
        files['Dockerfile'] = `FROM alpine:3.20
WORKDIR /app
COPY djong.json ./
COPY src ./src
CMD ["djong", "run", "src/main.dj"]
`;
      }

      files['.gitignore'] = `dist/
build/
.env
*.log
`;

      files['README.md'] = `# ${projectName}

Zero-dependency DjongLang starter project.

## Run

\`\`\`bash
djong run src/main.dj
\`\`\`

## Structure

- \`djong.json\` - Project manifest
- \`src/main.dj\` - Application entry point
`;
      break;
    }

    default:
      throw new Error(`Unsupported language: "${lang}"`);
  }

  return files;
}

/**
 * Scaffold a Djong Ecosystem project for the specified language into targetDir.
 *
 * @param {string} lang - Language key (`js`, `py`, `php`, `net`, `go`, `rs`, `djong`).
 * @param {string} targetDir - Destination directory path.
 * @param {ScaffoldOptions} [opts={}] - Scaffolding options.
 * @returns {ScaffoldResult} Summary of scaffolded files.
 */
export function scaffoldProject(lang, targetDir, opts = {}) {
  if (typeof lang !== 'string' || !lang.trim()) {
    throw new Error('Language argument is required.');
  }

  const normalizedLang = lang.trim().toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(SUPPORTED_LANGUAGES, normalizedLang)) {
    const valid = Object.keys(SUPPORTED_LANGUAGES).join(', ');
    throw new Error(`Unsupported language "${lang}". Supported languages: ${valid}`);
  }

  if (typeof targetDir !== 'string' || !targetDir.trim()) {
    throw new Error('Target directory argument is required.');
  }
  if (targetDir.includes('\0')) {
    throw new Error('Target directory cannot contain null bytes.');
  }
  if (/(?:^|[\\/])\.\.(?:[\\/]|$)/.test(targetDir)) {
    throw new Error('Path traversal ("..") is not allowed in target directory.');
  }

  const includeDocker = opts.docker !== false;
  const resolvedDir = path.resolve(targetDir);
  const projectName = sanitizeProjectName(path.basename(resolvedDir));
  const templates = buildTemplates(normalizedLang, projectName, includeDocker);

  fs.mkdirSync(resolvedDir, { recursive: true });

  const writtenFiles = [];
  for (const [relPath, content] of Object.entries(templates)) {
    const fullPath = path.resolve(resolvedDir, relPath);
    const relCheck = path.relative(resolvedDir, fullPath);
    if (relCheck.startsWith('..') || path.isAbsolute(relCheck)) {
      throw new Error(`Unsafe template file path: ${relPath}`);
    }
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, content, 'utf8');
    writtenFiles.push(relPath);
  }

  return {
    lang: normalizedLang,
    targetDir: resolvedDir,
    files: writtenFiles
  };
}

/**
 * Parse CLI arguments into flags and positional parameters.
 *
 * @param {string[]} argv - Raw CLI arguments (excluding node and script path).
 * @returns {{ help: boolean, list: boolean, docker: boolean, positional: string[] }}
 */
export function parseArgs(argv) {
  let help = false;
  let list = false;
  let docker = true;
  const positional = [];

  for (const arg of argv) {
    if (arg === '--help' || arg === '-h') {
      help = true;
    } else if (arg === '--list' || arg === '-l') {
      list = true;
    } else if (arg === '--docker' || arg === '--docker=true') {
      docker = true;
    } else if (arg === '--no-docker' || arg === '--docker=false') {
      docker = false;
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      positional.push(arg);
    }
  }

  return { help, list, docker, positional };
}

/**
 * Format help text for the CLI.
 *
 * @returns {string}
 */
export function formatHelp() {
  return [
    'Usage: create-djong <lang> <dir> [options]',
    '',
    'Zero-dependency universal project scaffolder for the Djong Ecosystem.',
    '',
    'Arguments:',
    '  <lang>          Target language (js, py, php, net, go, rs, djong)',
    '  <dir>           Output directory for the new project',
    '',
    'Options:',
    '  -h, --help      Show this help message',
    '  -l, --list      List all supported languages',
    '  --docker        Include a Dockerfile (default: true)',
    '  --no-docker     Omit Dockerfile from generated files',
    '',
    'Examples:',
    '  create-djong js my-app',
    '  create-djong py api-service',
    '  create-djong go edge-worker --no-docker'
  ].join('\n');
}

/**
 * Format the list of supported languages.
 *
 * @returns {string}
 */
export function formatLanguageList() {
  const lines = ['Supported Djong Ecosystem languages:', ''];
  for (const meta of Object.values(SUPPORTED_LANGUAGES)) {
    lines.push(`  ${meta.id.padEnd(7)} ${meta.name.padEnd(10)} ${meta.description}`);
  }
  return lines.join('\n');
}

/**
 * CLI entrypoint.
 *
 * @param {string[]} [argv=process.argv.slice(2)]
 * @returns {number} Exit code.
 */
export function runCli(argv = process.argv.slice(2)) {
  try {
    const parsed = parseArgs(argv);

    if (parsed.help) {
      console.log(formatHelp());
      return 0;
    }

    if (parsed.list) {
      console.log(formatLanguageList());
      return 0;
    }

    if (parsed.positional.length < 2) {
      console.error('Error: Both <lang> and <dir> are required.\n');
      console.error(formatHelp());
      return 1;
    }

    const [lang, targetDir] = parsed.positional;
    const result = scaffoldProject(lang, targetDir, { docker: parsed.docker });

    console.log(`Scaffolded ${SUPPORTED_LANGUAGES[result.lang].name} project in ${result.targetDir}`);
    for (const file of result.files) {
      console.log(`  + ${file}`);
    }
    return 0;
  } catch (err) {
    console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
    return 1;
  }
}

/**
 * Determine whether this module is being executed directly as a CLI script.
 *
 * @returns {boolean}
 */
function isDirectExecution() {
  if (!process.argv[1]) {
    return false;
  }
  const currentFile = path.resolve(fileURLToPath(import.meta.url));
  const invokedFile = path.resolve(process.argv[1]);
  if (process.platform === 'win32') {
    return currentFile.toLowerCase() === invokedFile.toLowerCase();
  }
  return currentFile === invokedFile;
}

if (isDirectExecution()) {
  process.exitCode = runCli();
}
