# The corpus

Everything `demo/dist/recipe-book.html` shows comes from these files. Each value is either held here, with
its source cited, or computed from held values by a named rule. The original Google Doc is in
`sources.json`, word for word. The rest is laid out in the shape of the book's layers.

| File | Layer | Holds |
|---|---|---|
| `sources.json` | | The original (35 paragraphs, verbatim, its italics kept); the step-by-step doc's lines that add to it; what we have been told since |
| `readings.json` | | Our readings: each choice the corpus makes that the original doesn't state. `confirm: true` marks the ones to ask about |
| `layers.json` | every layer | The layers themselves: each one's name, what it knows, the vocabularies it uses and its place in the stack and among the tabs. Each layer holds one Layer record (a `dcat:Dataset`) from this |
| `base.json` | original (local, PROV-O) and recipe (schema.org) | Stages, dishes, steps and places. The original layer takes each dish's name and each step's dishes, its stage and the `lines` it comes from (verbatim). The recipe layer takes the names again, the step `text` in our words, the dishes and stage again, the place (`tool`), the category, the note and the tips |
| `plan.json` | plan (P-Plan) | What comes before what, and the actions within each step |
| `flow.json` | flow (PROV-O) | What is made from what, including the juices |
| `time.json` | time (OWL-Time) | Durations, times before serving, soaking, the turkey bag's guide and this year's turkey |
| `kit.json` | kit (Wikidata) | Settings, vessels, compartments, and the Wikidata item for each appliance |
| `qty.json` | qty (QUDT) | Amounts, each with the words it came from |
| `food.json` | food (FoodOn) | What each ingredient is, its brand and state, and what the mixes contain |
| `ogs.json` | ogs (OGS) | The OGS crosswalk: courses, categories and methods |
| `CHECKLIST.md` | | Generated. The readings and step-doc lines to confirm, and where each is used |

## Citations

An `@from` beside a value names its source:

- `g07|quote` is paragraph g07 of the original, with the words quoted.
- `c-…` is a line of the step-by-step doc.
- `t-…` is something we have been told since.
- `r-…` is one of our readings.
- `vocab:foodon` (or `usda`, `ogs`, `wikidata`) is a vocabulary.
- `rule:…` means the value is computed.

`node demo/recipe-book/check.mjs` checks that every citation resolves. It checks that every value can be
found in the words it cites. It checks that every number in a step's text has a source. It checks that
every word of the original is held by some record. It also rewrites `CHECKLIST.md`.

To confirm a reading, set `"confirmed": "<date>"` on it in `readings.json` and run the check again.
To correct a reading, change the value and its reading.

`demo/recipe-book/build-data.mjs` compiles the corpus into the Alizarin graphs and layers. The models are
new and live in that file. The base is a skeleton: each model's root node and nothing else, with no
records. Every node comes from a layer, in that layer's ontology. With every layer off, the book is empty.

- **The original layer** is what the original says, in local terms with PROV-O for the quoted words. It
  holds each dish's name, and each step's dishes, stage of the day and the lines it comes from, verbatim.
- **The recipe layer** is schema.org's recipe vocabulary. A dish is a `Recipe` with a `name`, a
  `recipeCategory` and a `description`. A step is a `HowToStep` with its `text` in our words, its
  `HowToTool`s and `HowToTip`s, and it `isPartOf` each recipe it serves. Places are `HowToTool`s and
  ingredients `HowToSupply`s. It carries the names, dishes and stages as well, so it stands on its own.
- **The other seven layers** keep the demo's upper ontologies: P-Plan, PROV-O, OWL-Time, QUDT, FoodOn, OGS
  and Wikidata.

Alizarin derives a node's id from its alias. So a node that two layers both add (a step's dishes, its
stage, the instruction that the clock and the kitchen fill in) is one node. Where both layers are on, the
classes join and the topmost layer's property wins. The recipe layer goes on top, so with it on a dish is
a schema.org `Recipe` named by `schema:name`, and still a local `Dish`. Where schema.org has no term, the
local namespace (`https://example.org/recipe-book#`) fills in: the stage of the day, "only if wanted or
needed", the other place a step may happen, an alternative dish and the original's emphasis.

Each layer nests its nodes the way its ontology groups them. A step as written holds its lines and their
emphasis (PROV-O). An amount holds what it is of, a QUDT `QuantityValue` (value, unit, how approximate) and
the words the recipe used. The turkey's cooking time is the bag's rule beside what it took this year, an
OWL-Time interval. A step's placement holds its vessel, its compartment and how long it holds. An
ingredient's food is an instance of its FoodOn class, with how it is bought and how we matched it. Its OGS
profile is split the way OGS splits it: basic tastes, structure and provenance. A dish's USDA survey match
groups the food, its category and how near it is. The other tool sits under the tool it replaces. Shared
nodes stay at the root, so every layer that adds one puts it in the same place.

Where every value came from is one shared group on every record, `sources` (`prov:hadPrimarySource`). Every
layer adds its entries to it, and each entry links, by `prov:wasAttributedTo`, to the Layer record of the layer
that gave it. The same pattern holds a note two layers both make: a dish whose ingredients the original never
names has one `unlisted` group, with an entry from the dietitian's layer and one from the menu's, each linked to
its Layer. With both layers on, the dish has both entries; with one, it has that one.

A dish also holds three structures derived from its steps when the book is built: schema.org's
`recipeInstructions` (a `HowToSection` for each stage, holding its steps) and `recipeIngredient`; PROV's
qualified derivations (from which dish, by which step); and OGS's `components` (an ingredient or another dish,
with the cooking method that last applies to it). OGS also requires each component's `role`, but the original
never says it, so it is left out. The corpus files stay flat,
field by field, and the graph says where each field sits.

The JSON was generated once from the demo's data and the two documents. From then on it is the source and
is edited by hand. No generator needs re-running.
