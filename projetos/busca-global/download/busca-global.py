#!/usr/bin/env python3
"""
Busca Global — Projetos DEV-JM
Busca rápida por nome de arquivo ou texto dentro de arquivos em uma pasta.

Uso:
  python busca-global.py "termo" [caminho_opcional]
"""

import os
import sys

IGNORED_DIRS = {".git", "node_modules", "__pycache__", ".venv", "venv", "dist"}
TEXT_EXTS = {
    ".txt", ".md", ".py", ".js", ".ts", ".mjs", ".json", ".html", ".css",
    ".csv", ".xml", ".yml", ".yaml", ".ini", ".cfg", ".log", ".bat", ".ps1",
}


def search(term: str, root: str) -> None:
    term_lower = term.lower()
    matches = 0

    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in IGNORED_DIRS]
        for filename in filenames:
            full_path = os.path.join(dirpath, filename)
            rel_path = os.path.relpath(full_path, root)

            if term_lower in filename.lower():
                print(f"[ARQUIVO] {rel_path}")
                matches += 1

            _, ext = os.path.splitext(filename)
            if ext.lower() in TEXT_EXTS:
                try:
                    with open(full_path, "r", encoding="utf-8", errors="ignore") as f:
                        for lineno, line in enumerate(f, start=1):
                            if term_lower in line.lower():
                                snippet = line.strip()[:100]
                                print(f"[TEXTO]   {rel_path}:{lineno} -> {snippet}")
                                matches += 1
                                break
                except OSError:
                    continue

    print(f"\nTotal encontrado: {matches} resultado(s) para '{term}' em {os.path.abspath(root)}")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print('Uso: python busca-global.py "termo" [pasta]')
        sys.exit(1)
    query = sys.argv[1]
    target_dir = sys.argv[2] if len(sys.argv) >= 3 else "."
    search(query, target_dir)
