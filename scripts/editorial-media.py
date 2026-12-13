"""Materialize and audit the manually reviewed editorial image assignments."""
import argparse
import hashlib
import io
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import quote

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "src/data/catalog.json"
MANIFEST = ROOT / "src/data/editorial-media.json"
SOURCES = ROOT / "scripts/editorial-media-sources.json"
PUBLIC = ROOT / "public"


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def verify(path):
    with Image.open(path) as image:
        image.load()
        if image.format != "WEBP" or min(image.size) < 100:
            raise ValueError(f"Invalid editorial WebP: {path}")


def download(url):
    return subprocess.check_output([
        "curl", "--fail", "--silent", "--show-error", "--location",
        "--max-time", "45", "--max-filesize", "20000000",
        "--user-agent", "NerdOutEditorial/1.0 (https://nerdout.com.br; editorial asset downloads)",
        url,
    ])


def materialize(only=None):
    source = read(SOURCES)
    previous = read(MANIFEST)["assets"] if MANIFEST.exists() else {}
    assets = {}
    for key, row in source["assets"].items():
        # --only: baixa só as chaves pedidas; as demais reaproveitam o WebP e a atribuição já gerados
        if only is not None and key not in only and key in previous and (PUBLIC / previous[key]["path"]).exists():
            assets[key] = previous[key]
            continue
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", key):
            raise ValueError(f"Invalid asset key: {key}")
        if not all(row.get(field) for field in ("file", "author", "license", "licenseUrl")):
            raise ValueError(f"Missing attribution: {key}")
        name = row["file"].replace(" ", "_")
        filename = quote(name)
        digest = hashlib.md5(name.encode()).hexdigest()
        original = f"https://upload.wikimedia.org/wikipedia/commons/{digest[0]}/{digest[:2]}/{filename}"
        path = f"art/editorial/{key}.webp"
        destination = PUBLIC / path
        with Image.open(io.BytesIO(download(row.get("download", original)))) as decoded:
            image = ImageOps.exif_transpose(decoded).convert("RGBA")
            image.thumbnail((960, 960), Image.Resampling.LANCZOS)
            background = Image.new("RGBA", image.size, "white")
            background.alpha_composite(image)
            destination.parent.mkdir(parents=True, exist_ok=True)
            temporary = destination.with_suffix(".tmp")
            background.convert("RGB").save(temporary, format="WEBP", quality=82, method=4)
        verify(temporary)
        temporary.replace(destination)
        assets[key] = {
            "path": path,
            "title": row["file"],
            "source": row.get("source", f"https://commons.wikimedia.org/wiki/File:{filename}"),
            "author": row["author"],
            "license": row["license"],
            "licenseUrl": row["licenseUrl"],
        }
    manifest = {**source, "assets": assets}
    temporary = MANIFEST.with_suffix(".tmp")
    temporary.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temporary.replace(MANIFEST)


def audit():
    manifest = read(MANIFEST)
    catalog = read(CATALOG)
    definitive = set(read(ROOT / "src/data/activity-images.json"))
    activity_ids = {row["id"] for row in catalog["items"] if row["kind"] == "activity"}
    interest_ids = {row["slug"] for row in catalog["interests"]}
    assets = manifest["assets"]
    source = read(SOURCES)
    for section in ("interests", "activities", "mission"):
        if manifest[section] != source[section]:
            raise ValueError(f"Published and source {section} assignments differ")
    if assets.keys() != source["assets"].keys():
        raise ValueError("Published and source asset lists differ")
    for key, row in assets.items():
        if not all(row.get(field) for field in ("title", "source", "author", "license", "licenseUrl")):
            raise ValueError(f"Missing attribution: {row}")
        if row["path"] != f"art/editorial/{key}.webp":
            raise ValueError(f"Unexpected image path: {row['path']}")
        original = source["assets"][key]
        if row["title"] != original["file"] or any(
            row[field] != original[field] for field in ("author", "license", "licenseUrl")
        ):
            raise ValueError(f"Published attribution differs from the source: {key}")
        verify(PUBLIC / row["path"])
    for item in definitive:
        verify(PUBLIC / f"art/atividades/{item}.webp")
    if definitive - activity_ids:
        raise ValueError("Definitive image list contains unknown activities")
    missing = False
    for kind, expected, existing in (("interests", interest_ids, set()), ("activities", activity_ids, definitive)):
        mapping = manifest[kind]
        if set(mapping) - expected or set(mapping.values()) - set(assets):
            raise ValueError(f"{kind} contains invalid identifiers or image references")
        unmatched = expected - set(mapping) - existing
        print(f"{kind}: {len(expected) - len(unmatched)}/{len(expected)}")
        if unmatched:
            print("  Missing: " + ", ".join(sorted(unmatched)))
            missing = True
    if manifest["mission"] not in assets:
        print("missions: no verified general exploration image")
        missing = True
    else:
        print("missions: 1/1")
    print(f"Decoded editorial WebPs: {len(assets)}")
    return int(missing)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--download", action="store_true", help="download and convert the reviewed source list")
    parser.add_argument("--only", help="chaves separadas por vírgula para baixar; o resto é reaproveitado")
    args = parser.parse_args()
    if args.download:
        materialize(set(args.only.split(",")) if args.only else None)
    raise SystemExit(audit())
