import json
import sys
import urllib.error
import urllib.request
from pathlib import Path

ALLOWLISTED_HEADERS = ("content-type", "vary")
ROOT = Path(__file__).resolve().parent
REQUESTS = ROOT / "request-set.json"


def diff_response(left, right):
    diff = {}
    if left["status"] != right["status"]:
        diff["status"] = [left["status"], right["status"]]
    if left["body"] != right["body"]:
        diff["body"] = [left["body"], right["body"]]
    for name in ALLOWLISTED_HEADERS:
        if left["headers"].get(name) != right["headers"].get(name):
            diff["header:" + name] = [left["headers"].get(name), right["headers"].get(name)]
    return diff


def request(url, spec):
    data = json.dumps(spec["body"]).encode("utf-8") if "body" in spec else None
    req = urllib.request.Request(url + spec["path"], data=data, method=spec["method"])
    if data is not None:
        req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req, timeout=5) as response:
            raw = response.read().decode("utf-8")
            status = response.status
            headers = {k.lower(): v for k, v in response.headers.items()}
    except urllib.error.HTTPError as response:
        raw = response.read().decode("utf-8")
        status = response.status
        headers = {k.lower(): v for k, v in response.headers.items()}
    return {"status": status, "body": raw, "headers": headers}


def replay(base_url):
    specs = json.loads(REQUESTS.read_text(encoding="utf-8"))
    return {spec["name"]: request(base_url, spec) for spec in specs}


def main():
    if len(sys.argv) < 2:
        print("usage: parity.py capture BASE_URL OUTPUT", file=sys.stderr)
        print("usage: parity.py compare LEGACY_URL TARGET_URL", file=sys.stderr)
        return 2

    mode = sys.argv[1]
    if mode == "capture":
        if len(sys.argv) != 4:
            print("usage: parity.py capture BASE_URL OUTPUT", file=sys.stderr)
            return 2
        captured = replay(sys.argv[2])
        Path(sys.argv[3]).write_text(json.dumps(captured, indent=2, sort_keys=True), encoding="utf-8")
        print(sys.argv[3])
        return 0

    if mode == "compare":
        if len(sys.argv) != 4:
            print("usage: parity.py compare LEGACY_URL TARGET_URL", file=sys.stderr)
            return 2
        legacy = replay(sys.argv[2])
        target = replay(sys.argv[3])
        diffs = {name: diff_response(legacy[name], target[name]) for name in legacy if diff_response(legacy[name], target[name])}
        print(json.dumps(diffs, indent=2, sort_keys=True))
        return 1 if diffs else 0

    print("unknown mode", file=sys.stderr)
    return 2


if __name__ == "__main__":
    raise SystemExit(main())
