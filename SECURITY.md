# Security policy

> **Summary**
> - **What:** how to report a security problem in Tavola, and what happens next.
> - **Who:** a person who finds a security problem in Tavola or its packages.
> - **Decision:** report it privately on GitHub. The times come from [pins §13](docs/architecture/pins.md#13-release-rules).

**Status:** current. **Read next:** [engineering §8](docs/architecture/engineering.md#8-releases), [security](docs/architecture/security.md).

## Report a problem

Use [private vulnerability reporting](https://github.com/Obsidian-Owl/tavola/security/advisories/new) on GitHub. Do not open a public issue.

Give the version, the steps or the file that shows the problem, and its effect.

## What happens next

The security lead acknowledges a report, and publishes an advisory after the patch is released. [Pins §13](docs/architecture/pins.md#13-release-rules) gives the times for each step. [Engineering §8](docs/architecture/engineering.md#8-releases) gives the steps.

## Scope

The scope is this repository and the packages that it releases. A problem in a dependency is in scope when Tavola ships that dependency, such as Mermaid in the Diagram frame.

## Supported versions

Tavola has no release yet. [Pins §13](docs/architecture/pins.md#13-release-rules) gives the versions that get security patches after the first release.
