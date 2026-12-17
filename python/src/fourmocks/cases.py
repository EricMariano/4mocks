from typing import TypedDict

from .core import GenerationError, Metadata
from .documents import generate_document
from .profiles import generate_profile
from .rules import Field, Policy, mask, validate_document


class Suite(Metadata):
    field: Field
    base_profile: dict[str, str]
    policy: Policy
    cases: list[dict[str, str]]


def resolve_policy(field: Field, options: Policy | None) -> Policy:
    if options is None:
        options = {}
    if not isinstance(options, dict):
        raise GenerationError("policy", "Forneça um objeto.")
    for key in options:
        if key not in ("required", "input_format", "cnpj_types", "reject_repeated_digits"):
            raise GenerationError(key, "Remova o argumento desconhecido.")
    required = options.get("required", True)
    fmt = options.get("input_format", "raw_or_masked")
    if not isinstance(required, bool):
        raise GenerationError("policy.required", "Use true ou false.")
    if fmt not in ("raw_or_masked", "raw", "masked"):
        raise GenerationError("policy.input_format", "Use raw_or_masked, raw ou masked.")
    if options.get("reject_repeated_digits", True) is not True:
        raise GenerationError("policy.reject_repeated_digits", "A rejeição de dígitos repetidos é fixa.")
    policy: Policy = {"required": required, "input_format": fmt, "reject_repeated_digits": True}
    if field == "cpf" and "cnpj_types" in options:
        raise GenerationError("policy.cnpj_types", "Use cnpj_types apenas com cnpj.")
    if field == "cnpj":
        types = options.get("cnpj_types", ["numeric", "alphanumeric"])
        if (not isinstance(types, list) or not types
                or any(t not in ("numeric", "alphanumeric") for t in types)
                or len(set(types)) != len(types)):
            raise GenerationError("policy.cnpj_types", "Escolha numeric, alphanumeric ou ambos sem repetir.")
        policy["cnpj_types"] = types.copy()
    return policy


def case_values(field: Field, raw: str, seed: int) -> dict[str, str]:
    if field == "cpf":
        values = {"cpf.raw": raw, "cpf.masked": mask(field, raw)}
        bad_char = raw[:5] + "X" + raw[6:]
        source = raw
    else:
        source = generate_document(type="cnpj_alphanumeric", seed=seed)["raw"]
        values = {
            "cnpj.numeric_raw": raw, "cnpj.numeric_masked": mask(field, raw),
            "cnpj.alpha_raw": source, "cnpj.alpha_masked": mask(field, source),
        }
        bad_char = source[:-1] + "X"
    return {
        **values,
        f"{field}.empty": "",
        f"{field}.short": raw[:-1],
        f"{field}.long": raw + "0",
        f"{field}.bad_character": bad_char,
        f"{field}.bad_checksum": source[:-1] + str((int(source[-1]) + 1) % 10),
        f"{field}.repeated": "0" * len(raw),
    }


def generate_test_cases(*, field: Field, uf: str | None = None, city: str | None = None,
                        policy: Policy | None = None, include: list[str] | None = None,
                        seed: int | None = None) -> Suite:
    """Muda somente o campo alvo e calcula as expectativas locais na ordem canônica."""
    if field not in ("cpf", "cnpj"):
        raise GenerationError("field", "Use cpf ou cnpj.")
    resolved = resolve_policy(field, policy)
    kind = "person" if field == "cpf" else "company"
    result = generate_profile(kind=kind, uf=uf, city=city, seed=seed)
    profile = result.pop("profile")
    values = case_values(field, profile[field], result["seed"])
    if include is not None:
        if not isinstance(include, list) or not include:
            raise GenerationError("include", "Informe uma lista não vazia de casos.")
        if any(not isinstance(key, str) or key not in values for key in include):
            raise GenerationError("include", "Selecione casos do campo informado.", "UNKNOWN_CASE")
        if len(set(include)) != len(include):
            raise GenerationError("include", "Não repita identificadores.")
    cases = [
        {"id": key, "value": value, **validate_document(field, value, resolved)}
        for key, value in values.items() if include is None or key in include
    ]
    return {**result, "field": field, "base_profile": profile, "policy": resolved, "cases": cases}
