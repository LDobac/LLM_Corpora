"""Small fail-closed validator for the checked-in runtime contract schema.

This intentionally implements only the JSON Schema keywords present in the
locked contract. Unknown keywords fail instead of silently weakening checks.
"""

from __future__ import annotations

import json
import re
from datetime import datetime
from pathlib import Path
from typing import Any


SUPPORTED = {
    "$schema", "$id", "$defs", "$ref", "title", "oneOf", "type", "const",
    "enum", "pattern", "minLength", "minimum", "maximum", "minItems",
    "maxItems", "uniqueItems", "items", "additionalProperties", "required",
    "properties", "format",
}


class SchemaError(ValueError):
    pass


def load(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def _resolve(root: dict[str, Any], reference: str) -> dict[str, Any]:
    if not reference.startswith("#/"):
        raise SchemaError(f"external $ref is forbidden: {reference}")
    value: Any = root
    for token in reference[2:].split("/"):
        value = value[token.replace("~1", "/").replace("~0", "~")]
    return value


def _is_type(instance: Any, expected: str) -> bool:
    return {
        "object": isinstance(instance, dict),
        "array": isinstance(instance, list),
        "string": isinstance(instance, str),
        "boolean": isinstance(instance, bool),
        "integer": isinstance(instance, int) and not isinstance(instance, bool),
        "number": isinstance(instance, (int, float)) and not isinstance(instance, bool),
    }.get(expected, False)


def validate(instance: Any, schema: dict[str, Any], root: dict[str, Any] | None = None, location: str = "$") -> None:
    root = schema if root is None else root
    unknown = set(schema) - SUPPORTED
    if unknown:
        raise SchemaError(f"{location}: unsupported schema keywords {sorted(unknown)}")
    if "$ref" in schema:
        validate(instance, _resolve(root, schema["$ref"]), root, location)
        return
    if "oneOf" in schema:
        matches = 0
        failures: list[str] = []
        for branch in schema["oneOf"]:
            try:
                validate(instance, branch, root, location)
                matches += 1
            except SchemaError as error:
                failures.append(str(error))
        if matches != 1:
            raise SchemaError(f"{location}: oneOf matched {matches}; {failures}")
        return
    if "type" in schema and not _is_type(instance, schema["type"]):
        raise SchemaError(f"{location}: expected {schema['type']}, got {type(instance).__name__}")
    if "const" in schema and instance != schema["const"]:
        raise SchemaError(f"{location}: const mismatch")
    if "enum" in schema and instance not in schema["enum"]:
        raise SchemaError(f"{location}: value not in enum")
    if isinstance(instance, str):
        if "minLength" in schema and len(instance) < schema["minLength"]:
            raise SchemaError(f"{location}: string too short")
        if "pattern" in schema and re.fullmatch(schema["pattern"], instance) is None:
            raise SchemaError(f"{location}: pattern mismatch: {instance}")
        if schema.get("format") == "date-time":
            try:
                datetime.fromisoformat(instance.replace("Z", "+00:00"))
            except ValueError as error:
                raise SchemaError(f"{location}: invalid date-time") from error
    if isinstance(instance, (int, float)) and not isinstance(instance, bool):
        if "minimum" in schema and instance < schema["minimum"]:
            raise SchemaError(f"{location}: below minimum")
        if "maximum" in schema and instance > schema["maximum"]:
            raise SchemaError(f"{location}: above maximum")
    if isinstance(instance, list):
        if "minItems" in schema and len(instance) < schema["minItems"]:
            raise SchemaError(f"{location}: too few items")
        if "maxItems" in schema and len(instance) > schema["maxItems"]:
            raise SchemaError(f"{location}: too many items")
        if schema.get("uniqueItems"):
            normalized = [json.dumps(value, sort_keys=True, separators=(",", ":")) for value in instance]
            if len(set(normalized)) != len(normalized):
                raise SchemaError(f"{location}: duplicate array items")
        if "items" in schema:
            for index, value in enumerate(instance):
                validate(value, schema["items"], root, f"{location}[{index}]")
    if isinstance(instance, dict):
        required = set(schema.get("required", []))
        missing = required - set(instance)
        if missing:
            raise SchemaError(f"{location}: missing keys {sorted(missing)}")
        properties = schema.get("properties", {})
        if schema.get("additionalProperties") is False:
            extra = set(instance) - set(properties)
            if extra:
                raise SchemaError(f"{location}: additional keys {sorted(extra)}")
        for key, value in instance.items():
            if key in properties:
                validate(value, properties[key], root, f"{location}.{key}")


def validate_contract_record(instance: Any, schema_path: Path) -> None:
    contract = load(schema_path)
    validate(instance, contract, contract)
