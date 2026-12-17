from hashlib import sha256
from secrets import randbits
from typing import Literal, TypedDict

VERSION = "v1"
DIGITS = "0123456789"


class GenerationError(ValueError):
    def __init__(self, field: str, message: str, code: str = "INVALID_ARGUMENT"):
        self.code, self.field = code, field
        super().__init__(message)

    def as_dict(self) -> dict[str, str]:
        return {"code": self.code, "field": self.field, "message": str(self)}


class Metadata(TypedDict):
    seed: int
    generator_version: Literal["v1"]
    synthetic: Literal[True]


def metadata(seed: int | None) -> Metadata:
    if seed is None:
        seed = randbits(32)
    if type(seed) is not int or not 0 <= seed <= 0xFFFFFFFF:
        raise GenerationError("seed", "Use um inteiro entre 0 e 4294967295.")
    return {"seed": seed, "generator_version": VERSION, "synthetic": True}


def choice_index(seed: int, path: str, size: int, index: int = 0) -> int:
    key = f"{VERSION}|{seed}|{path}|{index}".encode("utf-8")
    return int.from_bytes(sha256(key).digest()[:4], "big") % size


def characters(seed: int, path: str, length: int, alphabet: str = DIGITS) -> str:
    return "".join(alphabet[choice_index(seed, path, len(alphabet), i)] for i in range(length))
