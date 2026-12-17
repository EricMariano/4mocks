"""Formulário isolado. Não importa o validador que produz as expectativas."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re
from urllib.parse import parse_qs, urlsplit

from fourmocks import GenerationError, generate_profile

HERE = Path(__file__).resolve().parent
WEIGHTS = {
    "cpf": (10, 9, 8, 7, 6, 5, 4, 3, 2),
    "cnpj": (5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2),
}
FORMATS = {
    "cpf": r"[0-9]{11}|[0-9]{3}\.[0-9]{3}\.[0-9]{3}-[0-9]{2}",
    "cnpj": r"[A-Z0-9]{12}[0-9]{2}|[A-Z0-9]{2}\.[A-Z0-9]{3}\.[A-Z0-9]{3}/[A-Z0-9]{4}-[0-9]{2}",
}


def accepts(field, value, fault):
    if not re.fullmatch(FORMATS[field], value):
        return False
    raw = value.translate(str.maketrans("", "", "./-"))
    if len(set(raw)) == 1:
        return False
    if fault and field == "cpf":
        return True  # Defeito proposital da demonstração.
    weights = WEIGHTS[field]
    for digit in raw[-2:]:
        total = sum((ord(c) - 48) * w for c, w in zip(raw, weights))
        if (total * 10 % 11) % 10 != int(digit):
            return False
        weights = (weights[0] + 1, *weights)
    return True


ROUTES = {
    "/api/pessoa": "person", "/api/empresa": "company", "/api/endereco": "address",
    "/api/veiculo": "vehicle", "/api/cartao": "card", "/api/uteis": "utils",
}


def get_sample(url):
    parsed = urlsplit(url)
    params = {}
    for key, values in parse_qs(parsed.query, keep_blank_values=True).items():
        if key not in ("seed", "city", "uf", "mask", "date_format", "cnpj_type") or len(values) != 1:
            raise GenerationError(key, "Use um parâmetro conhecido uma única vez.")
        value = values[0]
        if key == "seed":
            if not re.fullmatch("[0-9]{1,10}", value):
                raise GenerationError(key, "Use uma semente inteira de 0 a 4294967295.")
            value = int(value)
        if key == "mask":
            if value not in ("true", "false"):
                raise GenerationError(key, "Use true ou false.")
            value = value == "true"
        params[key] = value
    return generate_profile(kind=ROUTES[parsed.path], **params)


class Form(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def respond(self, body, mime="application/json", status=200):
        self.send_response(status)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'; form-action 'none'")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.partition("?")[0] in ROUTES:
            try:
                self.respond(json.dumps(get_sample(self.path), ensure_ascii=False).encode())
            except GenerationError as error:
                self.respond(json.dumps(error.as_dict()).encode(), status=400)
            return
        if self.path == "/samples":
            fixture = HERE.parent / "fixtures/suites-v1.json"
            self.respond(json.dumps(json.loads(fixture.read_text("utf-8"))["42"]).encode())
            return
        assets = {"/": ("generator.html", "text/html"), "/cadastro": ("index.html", "text/html"),
                  "/generator.js": ("generator.js", "text/javascript"),
                  "/generator.css": ("generator.css", "text/css"), "/form.js": ("form.js", "text/javascript"),
                  "/form.css": ("form.css", "text/css")}
        if self.path not in assets:
            self.send_error(404)
            return
        file, mime = assets[self.path]
        self.respond((HERE / file).read_bytes(), mime)

    def do_POST(self):
        if self.path not in ("/control", "/fault"):
            self.send_error(404)
            return
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 8192 or self.headers.get_content_type() != "application/json":
                raise ValueError
            profile = json.loads(self.rfile.read(size))
            if not isinstance(profile, dict) or ("cpf" in profile) == ("cnpj" in profile):
                raise ValueError
            field = "cpf" if "cpf" in profile else "cnpj"
            value = profile[field]
            if not isinstance(value, str):
                raise ValueError
        except ValueError:
            self.send_error(400)
            return
        other = ("name", "mobile") if field == "cpf" else ("company_name", "phone")
        if not all(profile.get(k) for k in ("city", "uf", "email", *other)):
            observed = "inconclusive"
        else:
            observed = "accept" if accepts(field, value, self.path == "/fault") else "reject"
        self.respond(json.dumps({"submitted": value, "observed": observed}).encode())


def create_server(port):
    return ThreadingHTTPServer(("127.0.0.1", port), Form)


if __name__ == "__main__":
    with create_server(4040) as server:
        print("http://127.0.0.1:4040", flush=True)
        server.serve_forever()
