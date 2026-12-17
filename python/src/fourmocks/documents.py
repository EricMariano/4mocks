from typing import Literal

from .core import DIGITS, GenerationError, Metadata, characters, metadata
from .rules import mask, with_checksum

DocumentType = Literal["cpf", "cnpj_numeric", "cnpj_alphanumeric"]


class Document(Metadata):
    type: DocumentType
    raw: str
    masked: str


def generate_document(*, type: DocumentType, seed: int | None = None) -> Document:
    """Gera um CPF ou CNPJ sintético com os dois dígitos verificadores."""
    if type not in ("cpf", "cnpj_numeric", "cnpj_alphanumeric"):
        raise GenerationError("type", "Use cpf, cnpj_numeric ou cnpj_alphanumeric.")
    info = metadata(seed)
    field = "cpf" if type == "cpf" else "cnpj"
    alpha = type == "cnpj_alphanumeric"
    alphabet = DIGITS + "ABCDEFGHIJKLMNOPQRSTUVWXYZ" if alpha else DIGITS
    base = characters(info["seed"], f"document.{type}.base", 9 if field == "cpf" else 12, alphabet)
    if alpha and base.isdigit():
        base = base[:-1] + "A"
    elif not alpha and len(set(base)) == 1:
        base = base[:-1] + str((int(base[-1]) + 1) % 10)
    raw = with_checksum(field, base)
    return {**info, "type": type, "raw": raw, "masked": mask(field, raw)}
