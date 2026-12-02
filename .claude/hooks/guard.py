#!/usr/bin/env python3
"""Claude Code PreToolUse guard.

Blocks (exit code 2, reason on stderr, which Claude sees):
- reading secrets files
- pushes to main, and force pushes
"""

import json
import re
import sys
from pathlib import Path


def block(reason: str) -> None:
    print(f"Blocked by guard: {reason}", file=sys.stderr)
    sys.exit(2)


def main() -> None:
    data = json.load(sys.stdin)
    tool = data.get("tool_name", "")
    inp = data.get("tool_input", {}) or {}

    if tool == "Read":
        name = Path(inp.get("file_path", "")).name
        if name == ".env" or name.startswith(".env.") and name != ".env.example":
            block("secrets files are never read by agents.")

    elif tool == "Bash":
        cmd = inp.get("command", "")
        if re.search(r"git\s+push\b.*(--force|\s-f\b)", cmd):
            block("force pushes are not allowed.")
        if re.search(r"git\s+push\b[^;&|]*?(?:^|\s|:)main(?=\s|$)", cmd):
            block("push your branch and open a PR; never push to main.")
        env_tokens = re.findall(r"(?<![\w./-])(\.env(?:\.[\w.-]+)?)(?![\w.-])", cmd)
        if any(t != ".env.example" for t in env_tokens):
            block("secrets files are never read by agents.")


if __name__ == "__main__":
    try:
        main()
    except SystemExit:
        raise
    except Exception as e:  # fail closed: a broken guard must not let actions through
        block(f"guard error ({type(e).__name__}: {e}).")
