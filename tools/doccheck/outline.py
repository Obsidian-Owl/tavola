#!/usr/bin/env python3
"""Print the headings of Markdown files, with line numbers and GitHub anchors.

Headings inside fenced code blocks are skipped. A fence closes only with the same
character, at least as many times as it opened, so nested examples stay inside.

Usage: python3 -I tools/doccheck/outline.py FILE.md [FILE2.md ...]
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from docs_check import headings  # noqa: E402


def main(paths):
    for p in paths:
        text = open(p, encoding="utf-8").read()
        print(f"== {p}")
        for line, level, title, anchor in headings(text):
            print(f"{line:5}  {'#' * level} {title}  (#{anchor})")


if __name__ == "__main__":
    main(sys.argv[1:])
