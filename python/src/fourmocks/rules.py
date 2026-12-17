import re
from typing import Literal, TypedDict

Field = Literal["cpf", "cnpj"]
CnpjType = Literal["numeric", "alphanumeric"]


class Policy(TypedDict, total=False):
    required: bool
    input_format: Literal["raw_or_masked", "raw", "masked"]
    cnpj_types: list[CnpjType]
    reject_repeated_digits: Literal[True]


def with_checksum(field: Field, base: str) -> str:
    for _ in range(2):
        # CPF usa pesos crescentes. No CNPJ eles voltam a 2 depois de 9.
        total = sum(
            (ord(char) - 48) * (2 + (index if field == "cpf" else index % 8))
            for index, char in enumerate(reversed(base))
        )
        remainder = total % 11
        base += str(0 if remainder < 2 else 11 - remainder)
    return base


def mask(field: Field, raw: str) -> str:
    if field == "cpf":
        return f"{raw[:3]}.{raw[3:6]}.{raw[6:9]}-{raw[9:]}"
    return f"{raw[:2]}.{raw[2:5]}.{raw[5:8]}/{raw[8:12]}-{raw[12:]}"


def _reason(field: Field, value: str, policy: Policy) -> str:
    if value == "":
        return "required" if policy.get("required", True) else "optional_empty"
    raw = re.sub(r"[./-]", "", value)
    pattern = r"[0-9]*" if field == "cpf" else r"[A-Z0-9]{0,12}[0-9]*"
    if not re.fullmatch(pattern, raw):
        return "invalid_character"
    if len(raw) != (11 if field == "cpf" else 14):
        return "wrong_length"
    masked = value != raw
    if masked and value != mask(field, raw):
        return "malformed_mask"
    if len(set(raw)) == 1:
        return "repeated_digits"
    if raw != with_checksum(field, raw[:-2]):
        return "invalid_checksum"
    if field == "cnpj" and "cnpj_types" in policy:
        variant = "numeric" if raw.isdigit() else "alphanumeric"
        if variant not in policy["cnpj_types"]:
            return "type_not_allowed"
    if policy.get("input_format", "raw_or_masked") not in ("raw_or_masked", "masked" if masked else "raw"):
        return "format_not_allowed"
    return "valid"


def validate_document(field: Field, value: str, policy: Policy | None = None) -> dict[str, str]:
    reason = _reason(field, value, policy or {})
    expected = "accept" if reason in ("valid", "optional_empty") else "reject"
    return {"expected": expected, "reason": reason}
