import hashlib
import json
import subprocess
import sys

from c3_pointer_sync_spec import HERE, OUTPUT


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def main():
    before = sha(OUTPUT["manifest"])
    run = subprocess.run([sys.executable, "build_c3_pointer_sync.py"], cwd=HERE, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if run.returncode:
        raise SystemExit(run.stdout + run.stderr)
    after = sha(OUTPUT["manifest"])
    passed = before == after
    report = {"schema_version": 1, "record_type": "authority-pointer-sync-determinism-audit", "comparison": {"path": str(OUTPUT["manifest"]), "before": before, "after": after, "byte_identical": passed}, "summary": {"passed": int(passed), "total": 1, "status": "pass" if passed else "fail"}}
    OUTPUT["determinism"].parent.mkdir(parents=True, exist_ok=True)
    OUTPUT["determinism"].write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report["summary"], indent=2))
    if not passed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
