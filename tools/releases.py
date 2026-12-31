"""Build the offline HTML and portable agent package from the public checkout."""
import base64
import hashlib
import json
import re
import sqlite3
import subprocess
import tempfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
APP = "frontier-progression.html"
PACK = "frontier-progression-agents.zip"


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


def dump(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"), allow_nan=False)


def cli(*args):
    result = subprocess.run(["node", "progression", *args, "--compact"], cwd=ROOT,
                            check=True, capture_output=True, text=True)
    return json.loads(result.stdout)["result"]


def offline():
    html = read("index.html").replace('<html lang="en">', '<html lang="en" data-bundled>')
    html = html.replace('href="agent.json"', 'href="https://tylerstraub.github.io/eve-frontier-progression/agent.json"')
    tags = re.findall(r'<script src="([\w./-]+)"></script>', html)
    if not tags or any(".." in f or f.startswith("/") for f in tags):
        raise ValueError("Review script links")
    program = "\n" + "\n;\n".join(read(name) for name in tags) + "\n"
    if "</script" in program.lower():
        raise ValueError("Closing tag in bundled script")
    for name in tags:
        html = html.replace(f'<script src="{name}"></script>', "")
    digest = base64.b64encode(hashlib.sha256(program.encode()).digest()).decode()
    html = html.replace("script-src 'self' file:", f"script-src 'sha256-{digest}'")
    html = html.replace("style-src 'self' file: 'unsafe-inline'", "style-src 'unsafe-inline'")
    html = html.replace('<link rel="stylesheet" href="web/theme.css">', "<style>"+read("web/theme.css")+"</style>")
    return html.replace("</body>", "<script>"+program+"</script>\n</body>")


def database(target, d):
    layout = json.loads(read("agent/layouts.json"))
    supply = json.loads(read("agent/supply.json"))
    db = sqlite3.connect(target)
    db.executescript(read("schema/reference.sql"))

    def put(table, *args):
        columns = ",".join("?" for _ in args)
        db.execute(f"INSERT INTO {table} VALUES({columns})", args)

    try:
        with db:
            for key, value in dict(d["evidence"], cycle=d["cycle"], schema=d["schema"]).items():
                put("metadata", key, str(value))
            for key, i in d["items"].items():
                put("items", i["id"], i["name"], i["category"], i["family"], i["kind"],
                    i["mass"], i["volume"], i["capacity"], d["notes"].get(key),
                    dump(i["reference"]), dump(i["bounds"]), dump(i["attrs"]))
            for r in d["recipes"].values():
                rid = r["recipe"]
                put("recipes", rid, r["label"], r["activity"], r["seconds"])
                for fid, cap in r["facilities"].items():
                    put("producers", rid, fid, cap)
                for o in r["outputs"]:
                    put("outputs", rid, o["output"], o["type_id"], o["quantity"],
                        int(bool(o["yield_op"])), dump(o["props"]))
                for s in r["inputs"]:
                    put("slots", rid, s["slot"], s["type_id"], s["quantity"], s["volume"], dump(s["traits"]))
                    for item, verdict in s["choices"].items():
                        put("choices", rid, s["slot"], item, verdict)
            for p in d["properties"].values():
                put("properties", p["prop"], p["name"], p.get("attribute"), p["aggregation"])
            for t in d["traits"].values():
                for p, interval in t["bounds"].items():
                    put("checks", t["trait"], t["name"], p, *interval)
            comparisons = subprocess.check_output([
                "node", "-e",
                "const d=require('./src/model')(),e=require('./src/engine')(d),a=require('./src/analysis')(d,e);"
                "const groups=Object.keys(a.groups);"
                "console.log(JSON.stringify(groups.flatMap(k=>['base','blend'].map(b=>a.compare(k,null,b)))))"
            ], cwd=ROOT)
            for group in json.loads(comparisons):
                for metric in group["columns"]:
                    for row in group["rows"]:
                        put("comparisons", group["group"], group["basis"], metric["key"], row["id"],
                            metric["label"], row["values"][metric["key"]])
            for s in layout["designs"]:
                put("designs", s["role"], s["level"], s["title"], s["tier"], int(s["stationary"]),
                    dump(s["targets"]), dump(s["screen"]))
                for n, m in enumerate(s["modules"]):
                    put("installed", s["role"], s["level"], m["section"], n, m["id"],
                        dump(m["anchor"]), dump(m["angles"]))
            for key, network in layout["networks"].items():
                put("presets", key, dump(network))
            for item, sets in supply["products"].items():
                for n, sources in enumerate(sets, 1):
                    put("supply_sets", item, n, len(sources), dump(sources))
                for source in sorted(set.intersection(*map(set, sets))):
                    put("essential_inputs", item, source)
            for n, sources in enumerate(supply["full"]["sets"], 1):
                put("full_sets", n, len(sources), dump(sources))
        if db.execute("PRAGMA integrity_check").fetchall() != [("ok",)] or db.execute("PRAGMA foreign_key_check").fetchall():
            raise ValueError("Invalid database")
        for table, count in {"items": 239, "recipes": 196, "outputs": 299, "slots": 503, "producers": 347,
                             "choices": 1285, "supply_sets": 7240, "full_sets": 368, "designs": 60}.items():
            if db.execute(f"SELECT count(*) FROM {table}").fetchone()[0] != count:
                raise ValueError("Unexpected count for "+table)
        if db.execute("SELECT type_id FROM essential_inputs WHERE product=97360").fetchall() != [(83899,)]:
            raise ValueError("Check the R50 inputs")
    finally:
        db.close()


def package_files():
    # Exact allowlist so local profiles, archives and extra examples stay local.
    yield from ["README.md", "NOTICE.md", "AGENTS.md", "index.html", "progression", "agent.json",
                "llms.txt", "tools/verify.js", "schema/inputs.json", "schema/reference.sql", "web/theme.css"]
    for stem in "AGENT INDEX JOBS METHOD PLAYBOOK".split():
        yield f"docs/{stem}.md"
    for stem in "fleet tree".split():
        yield f"docs/{stem}.png"
    for stem in "guide graph items layouts recipes supply".split():
        yield f"agent/{stem}.json"
    for stem in "adamant deep-safe field heat mixed-site orders rift shield starter two-crews".split():
        yield f"examples/{stem}.json"
    yield from re.findall(r'<script src="([\w./-]+)"></script>', read("index.html"))


def pack(target, database_path):
    with zipfile.ZipFile(target, "w") as archive:
        for name in sorted([*package_files(), "progression.sqlite"]):
            file = database_path if name == "progression.sqlite" else ROOT/name
            if file.is_symlink() or not file.is_file():
                raise ValueError("Expected a regular file "+name)
            entry = zipfile.ZipInfo("frontier-progression/"+name, date_time=(1980, 1, 1, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = (0o100755 if name == "progression" else 0o100644) << 16
            entry.compress_type = zipfile.ZIP_DEFLATED
            archive.writestr(entry, file.read_bytes())


def main():
    subprocess.run(["node", "tools/public-data.js"], cwd=ROOT, check=True)
    DIST.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=DIST) as folder:
        stage = Path(folder)
        app = stage / APP
        app.write_bytes(offline().encode())
        sql = stage / "progression.sqlite"
        database(sql, cli("catalogue"))
        bundle = stage / PACK
        pack(bundle, sql)
        sums = stage / "SHA256SUMS"
        sums.write_bytes("".join(hashlib.sha256(p.read_bytes()).hexdigest()+"  "+p.name+"\n"
                                 for p in [app, bundle]).encode())
        for file in [app, bundle, sql, sums]:
            file.replace(DIST / file.name)
    print(read("dist/SHA256SUMS"), end="")


if __name__ == "__main__":
    main()
