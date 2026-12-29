# Research: the doc view draws the layout blocks

> **Summary**
> - **What:** three checks made before the plan: find in page and print on a native disclosure, and an SVG line with no attribute writes.
> - **Who:** the implementer and the reviewers.
> - **Decision:** use a native `details`, a print rule on `::details-content`, and the SVG DOM for the trend line.

**Status:** current. **Read next:** [plan](plan.md#1-approach).

## 1. Find in page

Chromium opens a closed `details` when the browser's find in page matches text inside it. The script call `window.find` does not open it: a check in Chromium 159 found the match but left the section closed. So S-005 proves the conditions that the browser needs: a native disclosure, with no `hidden` attribute and no `display: none`.

## 2. Print

A print rule of `details::details-content { content-visibility: visible; display: block }` shows the content of a closed section. A check in Chromium 159 under print media found the text visible. This needs no script, so the reader's open state stays as it was.

## 3. Trend line

`createElementNS`, `viewBox.baseVal` and `points.appendItem` build an SVG line with no `setAttribute` call. A check in Chromium 159 gave `<svg viewBox="0 0 100 24"><polyline points="0 10 50 2 100 20">`. The sink lint of `packages/view/src` therefore needs no new exception. `ariaHidden` hides the line from assistive tools.
