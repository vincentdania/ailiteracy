"""Check every skill in this Starter Kit with Hermes Agent's own validators.

Run it from a Hermes Agent source checkout, with that checkout's Python:

    cd /path/to/hermes-agent
    python /path/to/starter-kit/tools/validate_skills.py /path/to/starter-kit

For each skill it runs, in order:
  1. the frontmatter validator Hermes uses when it saves a skill,
  2. the skill-index description budget check,
  3. the skill linter (authoring standards) — warnings count as failures here,
  4. the Skills Guard security scanner, at the strictest ("community") trust level,
  5. a real load: the skills are copied into a temporary HERMES_HOME and opened
     with skill_view, the same call the agent makes.
It exits non-zero if anything fails.
"""
from __future__ import annotations

import json
import os
import shutil
import sys
import tempfile
from pathlib import Path


def main() -> int:
    kit = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent).resolve()
    skills_root = kit / "skills"
    skill_files = sorted(skills_root.rglob("SKILL.md"))
    if not skill_files:
        print(f"No skills found under {skills_root}")
        return 1

    home = Path(tempfile.mkdtemp(prefix="starter-kit-home-"))
    os.environ["HERMES_HOME"] = str(home)
    sys.path.insert(0, os.getcwd())

    from tools.skill_linter import lint_skill
    from tools.skill_manager_tool import _description_budget_error, _validate_frontmatter
    from tools.skills_guard import scan_skill

    failures = 0
    for skill_md in skill_files:
        skill_dir = skill_md.parent
        rel = skill_dir.relative_to(skills_root)
        problems: list[str] = []
        content = skill_md.read_text(encoding="utf-8")
        if error := _validate_frontmatter(content):
            problems.append(f"frontmatter: {error}")
        if error := _description_budget_error(content):
            problems.append(f"description: {error}")
        for finding in lint_skill(skill_md):
            problems.append(f"lint {finding.severity} {finding.rule}: {finding.message}")
        scan = scan_skill(skill_dir, source="community")
        if scan.verdict != "safe" or scan.findings:
            problems.append(f"security scan verdict {scan.verdict}: " + "; ".join(f"{f.pattern_id} {f.file}:{f.line} {f.description}" for f in scan.findings))
        status = "FAIL" if problems else "ok"
        print(f"[{status}] {rel}")
        for problem in problems:
            print(f"    - {problem}")
        failures += bool(problems)

    # Install into a throwaway Hermes home and load each skill the way the agent does.
    shutil.copytree(skills_root, home / "skills", dirs_exist_ok=True)
    from tools.skills_tool import skill_view

    for skill_md in skill_files:
        name = skill_md.parent.name
        result = json.loads(skill_view(name))
        loaded = bool(result.get("success")) and name in json.dumps(result)
        print(f"[{'ok' if loaded else 'FAIL'}] load {name}")
        if not loaded:
            print(f"    - {json.dumps(result)[:300]}")
            failures += 1

    shutil.rmtree(home, ignore_errors=True)
    print(f"\n{len(skill_files)} skills checked, {failures} problem(s).")
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
