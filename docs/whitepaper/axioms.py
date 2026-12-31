# /// script
# requires-python = ">=3.10"
# dependencies = ["rdflib==7.6.0"]
# ///
"""Writes axioms.json: what the published ontologies say about the terms the book uses, for classes.mjs.

    uv run docs/whitepaper/axioms.py [folder of downloaded files]

It takes only four kinds of axiom (subclass, subproperty, domain and range, disjointness), between named terms,
and only for the terms the built layers use and the terms above them. Run it after `node build.mjs`, and again
when the book takes up a new term. With a folder, files already there are read instead of being fetched.
"""
import datetime, hashlib, json, pathlib, sys, urllib.request
from rdflib import OWL, RDF, RDFS, Graph, URIRef

HERE = pathlib.Path(__file__).parent
SOURCES = [
    ("prov.ttl", "PROV-O", "https://www.w3.org/ns/prov-o.ttl", "turtle"),
    ("time.ttl", "OWL-Time", "https://www.w3.org/2006/time", "turtle"),
    ("pplan.owl", "P-Plan", "http://purl.org/net/p-plan", "xml"),
    ("bfo.owl", "Basic Formal Ontology", "http://purl.obolibrary.org/obo/bfo.owl", "xml"),
    ("iao.owl", "Information Artifact Ontology", "http://purl.obolibrary.org/obo/iao.owl", "xml"),
    ("schema.ttl", "schema.org", "https://schema.org/version/latest/schemaorg-current-https.ttl", "turtle"),
]
ACCEPT = {"turtle": "text/turtle", "xml": "application/rdf+xml"}

folder = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
onto, sources = Graph(), []
for file, name, url, form in SOURCES:
    if folder and (folder / file).exists():
        data = (folder / file).read_bytes()
    else:
        request = urllib.request.Request(url, headers={"Accept": ACCEPT[form], "User-Agent": "curl"})
        data = urllib.request.urlopen(request, timeout=60).read()
    g = Graph().parse(data=data, format=form)
    onto += g
    version = next((str(v) for p in (OWL.versionIRI, OWL.versionInfo) for v in g.objects(None, p)), None)
    sources.append({"name": name, "url": url, "version": version, "sha256": hashlib.sha256(data).hexdigest()})

pairs = lambda p: {(str(a), str(b)) for a, b in onto.subject_objects(p) if isinstance(a, URIRef) and isinstance(b, URIRef)}
sub, subp = pairs(RDFS.subClassOf), pairs(RDFS.subPropertyOf)
for a, b in pairs(OWL.equivalentClass):
    sub |= {(a, b), (b, a)}
domain, range_, disjoint = pairs(RDFS.domain), pairs(RDFS.range), pairs(OWL.disjointWith)


def up(terms, edges):
    seen, todo = set(terms), list(terms)
    while todo:
        t = todo.pop()
        for a, b in edges:
            if a == t and b not in seen:
                seen.add(b)
                todo.append(b)
    return seen


book = json.loads((HERE / "../../dist/recipe-book-layers.json").read_text())
graphs = [g for layer in book["layers"].values() for g in layer["graphs"].values()]
classes = {c for g in graphs for n in g["nodes"] for c in ([n["ontologyclass"]] if isinstance(n["ontologyclass"], str) else n["ontologyclass"] or [])}
properties = up({e["ontologyproperty"] for g in graphs for e in g["edges"] if e["ontologyproperty"]}, subp)
alignments = json.loads((HERE / "alignments.json").read_text())["alignments"]
classes |= {x for a in alignments for x in (a["class"], a["beneath"])}
classes |= {b for a, b in domain | range_ if a in properties}
classes = up(classes, sub | {(a["class"], a["beneath"]) for a in alignments})

keep = lambda edges, terms: sorted([a, b] for a, b in edges if a in terms and b != a)
out = {
    "about": "Axioms taken from the published ontologies by axioms.py, for the terms the book uses. Each remains under its publisher's own licence.",
    "read": datetime.date.today().isoformat(),
    "sources": sources,
    "subClassOf": keep(sub, classes),
    "subPropertyOf": keep(subp, properties),
    "domain": keep(domain, properties),
    "range": keep(range_, properties),
    "disjointWith": sorted([a, b] for a, b in disjoint if a in classes and b in classes),
}
(HERE / "axioms.json").write_text(json.dumps(out, indent=1) + "\n")
print({k: len(v) for k, v in out.items() if isinstance(v, list)})
for s in sources:
    print(s["name"], "|", s["version"])
