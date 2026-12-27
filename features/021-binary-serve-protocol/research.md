# Research: binary and serve protocol

> **Summary**
> - **What:** the checked facts behind the build and the time limit of SL-13.
> - **Who:** the implementer and the reviewers.
> - **Decision:** `node --build-sea` with an ESM bundle, and a Worker made from a bundled string, both checked in a spike on 27 December 2026.

**Status:** current. **Read next:** [plan](plan.md#1-approach).

## 1. Decisions

| Question | Decision | Evidence |
|---|---|---|
| Which build command? | `node --build-sea sea-config.json`, added in Node.js 25.5.0. It writes the executable with no postject step. | [Node.js 26 SEA docs](https://nodejs.org/download/release/v26.14.0/docs/api/single-executable-applications.html) |
| ESM or CommonJS main? | ESM, with `"mainFormat": "module"`. A spike on Node.js 26.15.0 for Linux x64 ran an ESM main that started a Worker. | Spike, 27 December 2026 |
| How does the binary start a Worker with no file beside it? | `new Worker(source, { eval: true })`, where `source` is the Worker bundle as a string constant. The spike ended a busy Worker with `terminate` after 500 ms. | Spike, 27 December 2026 |
| Code cache or snapshot? | Neither. Both must be off for a cross-platform build, and snapshots do not work with an ESM main. | Node.js 26 SEA docs |
| Where does each target build? | On a native GitHub runner, so each target runs its own tests. Node's own CI skips SEA tests on macOS x64. | Node.js 26 SEA docs |
| `NODE_OPTIONS` | `execArgvExtension: "none"`, so the environment cannot add `--require` or `--inspect` to the binary. The default, `env`, reads `NODE_OPTIONS`. | Node.js 26 SEA docs |
| `NODE_COMPILE_CACHE` and `SIGUSR1` | `cli.ts` deletes `NODE_COMPILE_CACHE`, so the parse Worker reads no V8 code cache from that folder. The SEA config sets `--disable-sigusr1`, so the signal opens no inspector port. | At 32fffba, a separate validation session saw the Worker accept a cached V8 code file, and SIGUSR1 open port 9229. |
| macOS signature | `codesign --sign -` after the build, so the binary runs on Apple silicon. SL-60 tests the Developer ID signature. | Node.js 26 SEA docs |
| Binary size | About 146 MiB on Linux x64, mostly the Node.js executable | Spike, 27 December 2026 |
| Line cap | 48 MiB, the serve request line row of pins §10. A 32 MiB file is 44,739,244 bytes of base64, and the cap leaves over 3 MiB for the envelope. | Pins §10 file limit |
| `eval` in the CLI | The Worker source is a constant from the build, never input. The no-code-generation control covers the core only. | [Implementation §2](../../docs/architecture/implementation.md#2-one-core) |

## 2. Read next

- [Plan](plan.md): the design and the test strategy.
