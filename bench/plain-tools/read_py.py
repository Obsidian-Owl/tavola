"""FR-008: PyYAML with safe_load. Reads a JSON list of YAML texts on stdin; prints typed JSON.

Throw-away harness for SL-06: this branch never merges.
"""

import datetime
import json
import math
import sys

import yaml


def to_typed(value):
    if isinstance(value, (datetime.date, datetime.datetime)):
        return {"$timestamp": value.isoformat()}
    if isinstance(value, list):
        return [to_typed(item) for item in value]
    if isinstance(value, dict):
        return {str(key) if not isinstance(key, str) else key: to_typed(item) for key, item in value.items()}
    if isinstance(value, float) and (math.isinf(value) or math.isnan(value)):
        return {"$number": repr(value)}
    if isinstance(value, bytes):
        return {"$binary": value.hex()}
    return value


def load_with_pyyaml(texts):
    results = []
    for text in texts:
        try:
            results.append({"value": to_typed(yaml.safe_load(text))})
        except yaml.YAMLError as problem:
            results.append({"error": str(problem)})
    return results


if __name__ == "__main__":
    sys.stdout.write(json.dumps(load_with_pyyaml(json.load(sys.stdin)), ensure_ascii=False))
