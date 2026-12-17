from base64 import b64encode
from importlib.resources import files
import json
from typing import Literal, TypedDict
import unicodedata

from .core import GenerationError, Metadata, characters, choice_index, metadata
from .documents import generate_document
from .rules import CnpjType

CATALOG = json.loads(files("fourmocks").joinpath("catalog.json").read_text("utf-8"))


class ProfileResult(Metadata):
    profile: dict[str, str]


def normalize(value: str) -> str:
    decomposed = unicodedata.normalize("NFD", value.strip().lower())
    return "".join(c for c in decomposed if unicodedata.category(c) != "Mn")


def location(seed: int, uf: str | None, city: str | None) -> dict[str, str]:
    capitals = CATALOG["capitals"]
    if uf is not None:
        if not isinstance(uf, str) or uf.strip().upper() not in {p["uf"] for p in capitals}:
            raise GenerationError("uf", "Use uma sigla de UF brasileira.", "UNSUPPORTED_UF")
        uf = uf.strip().upper()
    if city is not None:
        key = normalize(city) if isinstance(city, str) else ""
        place = next((p for p in capitals if normalize(p["city"]) == key), None)
        if not place:
            raise GenerationError("city", "Use uma das 27 capitais brasileiras.", "UNSUPPORTED_CITY")
        if uf and uf != place["uf"]:
            raise GenerationError("city", "Use a capital da UF informada ou omita a cidade.", "LOCATION_MISMATCH")
        return place
    if uf:
        return next(p for p in capitals if p["uf"] == uf)
    return capitals[choice_index(seed, "profile.capital", len(capitals))]


Kind = Literal["person", "company", "address", "vehicle", "card", "utils"]
HEX = "0123456789abcdef"


def pick(seed: int, key: str):
    values = CATALOG[key]
    return values[choice_index(seed, "profile." + key, len(values))]


def format_value(value: str, template: str, enabled: bool) -> str:
    if not enabled:
        return value
    chars = iter(value)
    return "".join(next(chars) if char == "#" else char for char in template)


def profile_date(seed: int, kind: Kind, br: bool) -> tuple[str, str]:
    path = "profile." + kind
    year = (1960 if kind == "person" else 1980) + choice_index(seed, path + ".year", 45)
    month = 1 + choice_index(seed, path + ".month", 12)
    day = 1 + choice_index(seed, path + ".day", 28)
    sign = (month - 1 + (day >= CATALOG["zodiac_start"][month - 1])) % 12
    date = f"{day:02}/{month:02}/{year}" if br else f"{year}-{month:02}-{day:02}"
    return date, CATALOG["zodiac"][sign]


def address(seed: int, place: dict, mask: bool) -> dict[str, str]:
    postal = place["postal_prefix"] + characters(seed, "address.postal", 3)
    return {
        "city": place["city"], "uf": place["uf"],
        "postal_code": format_value(postal, "#####-###", mask),
        "street": pick(seed, "streets"), "number": str(1 + choice_index(seed, "address.number", 999)),
        "complement": pick(seed, "complements"), "neighborhood": pick(seed, "neighborhoods"),
    }


def registration(seed: int, kind: Kind, place: dict, mask: bool, br: bool, cnpj_type: CnpjType | None):
    data = address(seed, place, mask)
    data["email"] = f"{kind}.{seed}@example.com"
    phone = place["ddd"] + "3" + characters(seed, "profile.phone", 7)
    data["phone"] = format_value(phone, "(##) ####-####", mask)
    date, sign = profile_date(seed, kind, br)
    doc_format = "masked" if mask else "raw"
    if kind == "company":
        doc_type = "cnpj_alphanumeric" if cnpj_type == "alphanumeric" else "cnpj_numeric"
        template = place["ie_mask"]
        ie = characters(seed, "company.ie", template.count("#"))
        return {
            **data, "company_name": pick(seed, "companies"),
            "cnpj": generate_document(type=doc_type, seed=seed)[doc_format],
            "state_registration": format_value(ie, template, mask),
            "opening_date": date, "website": f"https://empresa-{seed}.example.com",
        }
    first = pick(seed, "first_names")
    last = pick(seed, "last_names")
    mobile = place["ddd"] + "9" + characters(seed, "profile.mobile", 8)

    def parent(sex: str) -> str:
        names = [n["name"] for n in CATALOG["first_names"] if n["sex"] == sex and n != first]
        return names[choice_index(seed, "person.parent." + sex, len(names))] + " " + last

    return {
        **data, "name": first["name"] + " " + last, "sex": first["sex"],
        "cpf": generate_document(type="cpf", seed=seed)[doc_format],
        "rg": format_value(characters(seed, "person.rg", 9), "##.###.###-#", mask),
        "birth_date": date, "zodiac_sign": sign,
        "mother_name": parent("Feminino"), "father_name": parent("Masculino"),
        "mobile": format_value(mobile, "(##) #####-####", mask),
    }


def vehicle(seed: int, place: dict, mask: bool):
    letters = characters(seed, "vehicle.letters", 4, "ABCDEFGHIJKLMNOPQRSTUVWXYZ")
    digits = characters(seed, "vehicle.digits", 3)
    plate = letters[:3] + digits[0] + letters[3] + digits[1:]
    base = characters(seed, "vehicle.renavam", 10)
    total = sum(int(c) * (2 + i % 8) for i, c in enumerate(reversed(base)))
    renavam = base + str((total * 10 % 11) % 10)
    return {
        **pick(seed, "vehicles"), "city": place["city"], "uf": place["uf"],
        "plate": format_value(plate, "###-####", mask),
        "renavam": format_value(renavam, "##########-#", mask),
        "year": str(2020 + choice_index(seed, "vehicle.year", 6)), "color": pick(seed, "colors"),
    }


def card(seed: int, mask: bool):
    sample = pick(seed, "test_cards")
    name = pick(seed, "first_names")["name"] + " " + pick(seed, "last_names")
    month = 1 + choice_index(seed, "card.month", 12)
    return {
        "number": format_value(sample["number"], "####-####-####-####", mask),
        "brand": sample["brand"], "holder": name,
        "expiration": f"{month:02}-{30 + choice_index(seed, 'card.year', 6)}",
        "cvv": characters(seed, "card.cvv", 3),
    }


def sample_uuid(seed: int, version: int) -> str:
    path = f"utils.uuid{version}"
    value = characters(seed, path, 32, HEX)
    variant = characters(seed, path + ".variant", 1, "89ab")
    # Dados sintéticos de v1. O identificador do nó não vem do computador.
    time_hi = "1eb" if version == 1 else value[13:16]
    node = "03" + value[22:] if version == 1 else value[20:]
    return f"{value[:8]}-{value[8:12]}-{version}{time_hi}-{variant}{value[17:20]}-{node}"


def utilities(seed: int):
    plain = f"4Mocks · teste {seed}"
    ip = characters(seed, "utils.ipv6", 24, HEX)
    mac = "02" + characters(seed, "utils.mac", 10, HEX)
    return {
        **pick(seed, "clients"), "timezone": pick(seed, "timezones"),
        "ipv4": f"192.0.2.{1 + choice_index(seed, 'utils.ipv4', 254)}",
        "ipv6": "2001:db8:" + ":".join(ip[i:i+4] for i in range(0, 24, 4)),
        "mac": ":".join(mac[i:i+2] for i in range(0, 12, 2)),
        "uuid_v1": sample_uuid(seed, 1), "uuid_v4": sample_uuid(seed, 4),
        "plain_text": plain, "base64": b64encode(plain.encode()).decode(),
    }


def generate_profile(*, kind: Kind, uf: str | None = None, city: str | None = None,
                     cnpj_type: CnpjType | None = None, mask: bool = False,
                     date_format: Literal["iso", "br"] = "iso", seed: int | None = None) -> ProfileResult:
    """Gera dados locais. Máscaras e formato de data não alteram a sequência."""
    if kind not in ("person", "company", "address", "vehicle", "card", "utils"):
        raise GenerationError("kind", "Use person, company, address, vehicle, card ou utils.")
    if cnpj_type is not None and (kind != "company" or cnpj_type not in ("numeric", "alphanumeric")):
        raise GenerationError("cnpj_type", "Use numeric ou alphanumeric apenas para empresas.")
    if not isinstance(mask, bool) or date_format not in ("iso", "br"):
        raise GenerationError("mask" if not isinstance(mask, bool) else "date_format",
                              "Use mask booleano e date_format iso ou br.")
    info = metadata(seed)
    seed = info["seed"]
    if kind in ("card", "utils"):
        if uf is not None or city is not None:
            raise GenerationError("uf" if uf is not None else "city", "Omita a localização para card e utils.")
        profile = card(seed, mask) if kind == "card" else utilities(seed)
    else:
        place = location(seed, uf, city)
        if kind == "vehicle":
            profile = vehicle(seed, place, mask)
        elif kind == "address":
            profile = address(seed, place, mask)
        else:
            profile = registration(seed, kind, place, mask, date_format == "br", cnpj_type)
    return {**info, "profile": profile}
