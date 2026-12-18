"""Monta o site estático e usa a biblioteca do projeto para as amostras."""
import json
from pathlib import Path
from shutil import copyfile

from fourmocks import generate_document

SOURCE = Path(__file__).resolve().parent
DEST = SOURCE.parent / "build/pages"
TYPES = ("cpf", "cnpj_numeric", "cnpj_alphanumeric")
DEST.mkdir(parents=True, exist_ok=True)
for asset in ("index.html", "styles.css", "app.js", "mark.svg"):
    copyfile(SOURCE / asset, DEST / asset)

samples = {
    kind: [generate_document(type=kind, seed=seed) for seed in range(100)]
    for kind in TYPES
}
golden = json.loads((SOURCE.parent / "fixtures/documents-v1.json").read_text("utf-8"))
for seed in (0, 42):
    for kind in TYPES:
        assert samples[kind][seed]["raw"] == golden[str(seed)][kind]
(DEST / "samples.json").write_text(json.dumps(samples, separators=(",", ":")), "utf-8")
