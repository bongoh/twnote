#!/usr/bin/env python3
"""Update salted, stretched SHA-256 hash in js/auth-gate.js without storing plaintext password.

Usage:
  python3 scripts/set_gate_password.py <new_password>
  python3 scripts/set_gate_password.py   # prompts securely via getpass
"""

from __future__ import annotations

import getpass
import hashlib
import re
import secrets
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
AUTH_GATE_JS = ROOT_DIR / "js" / "auth-gate.js"
ITERATIONS = 5000


def derive_hash(password: str, salt: str, iterations: int = ITERATIONS) -> str:
    h = hashlib.sha256(f"{salt}:{password}".encode("utf-8")).hexdigest()
    for _ in range(1, iterations):
        h = hashlib.sha256(f"{h}:{salt}".encode("utf-8")).hexdigest()
    return h


def main() -> int:
    if len(sys.argv) >= 2:
        pw = sys.argv[1].strip()
    else:
        pw = getpass.getpass("Enter new gate password: ").strip()

    if not pw:
        print("ERROR: Password cannot be empty.", file=sys.stderr)
        return 1

    if not AUTH_GATE_JS.exists():
        print(f"ERROR: Missing {AUTH_GATE_JS}", file=sys.stderr)
        return 1

    salt = secrets.token_hex(16)
    digest = derive_hash(pw, salt, ITERATIONS)

    src = AUTH_GATE_JS.read_text(encoding="utf-8")
    new_src, n_salt = re.subn(r'var SALT = "[^"]*";', f'var SALT = "{salt}";', src, count=1)
    new_src, n_iter = re.subn(r"var ITERATIONS = \d+;", f"var ITERATIONS = {ITERATIONS};", new_src, count=1)
    new_src, n_hash = re.subn(r'var EXPECTED_HASH = "[^"]*";', f'var EXPECTED_HASH = "{digest}";', new_src, count=1)

    if n_salt != 1 or n_iter != 1 or n_hash != 1:
        print("ERROR: Could not locate SALT/ITERATIONS/EXPECTED_HASH constants in js/auth-gate.js", file=sys.stderr)
        return 1

    AUTH_GATE_JS.write_text(new_src, encoding="utf-8")
    print(f"OK: Updated salted SHA-256 ({ITERATIONS} iterations) in {AUTH_GATE_JS.relative_to(ROOT_DIR)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
