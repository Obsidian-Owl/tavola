/**
 * The environment of a child process with coverage off, so the gates of factory:test stay the same
 * and the time limits of the tests that the child runs hold. Node puts a deleted NODE_V8_COVERAGE
 * back into a child's environment, but an empty value turns coverage off.
 */
export function childEnvironment(): NodeJS.ProcessEnv {
  return { ...process.env, NODE_V8_COVERAGE: "" };
}
