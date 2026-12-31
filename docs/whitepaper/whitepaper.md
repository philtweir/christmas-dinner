---
title: Layered Records
subtitle: Switchable ontology layers over one knowledge graph, worked through a family Christmas dinner
author: Phil Weir
org: Flax & Teal Limited
date: December 2026
version: Version 0.2 (draft)
doi: doi.org/10.5281/zenodo.25826952
licence: CC BY 4.0
---

::: abstract
**Abstract.** A record of a real process rarely belongs to one domain. A turkey is a bird, an ingredient, a set of nutrients and a part of a regional tradition, and each of those has its own ontology. We describe *layered records*: shared record identifiers over which each ontology lays its own layer of fields, values and sources, so that a reader can switch any layer on or off. We give the idea a small formal basis. A layer is a set of entries on shared identifiers, and a stack of layers is read by one fixed rule. When no two layers disagree on a single-valued group of fields, the reading is the union of the layers, whatever their order, and switching a layer off removes exactly what that layer alone said. Where layers do disagree, the reading is an override by priority, and those guarantees go. A shared identifier is read as a correspondence between the layers' individuals, not as a claim of identity. We work the model through an informally dictated family recipe for a Christmas dinner of eighteen dishes, built with the open-source Alizarin libraries on records in the Arches format; its ten layers meet the condition, checked under all 1,024 combinations. Agreeing on every value, some layers still disagree about what a thing is: merged into one graph, they contradict the published axioms of PROV-O under 510 of those combinations, and kept as one graph each, under none. We set it beside three other uses of the same model, layered by source, by scope and by owner, and say what remains ungrounded.
:::

## 1. One thing, many meanings

Ontologies are usually adopted one at a time. An organization chooses a model for its domain, maps its data into it, and gains a shared vocabulary. What it does not gain is the context held in other domains about the same things: the building material that is also the subject of new research, or the ingredient that is also an allergen. Formal work on this has a long history, from contexts as first-class objects [@mccarthy; @guha] and contextualized ontologies with explicit bridges between them [@cowl; @ddl], to the CIDOC CRM's family of harmonized extensions [@doerr] and the distinction between what a thing *is* and the roles it plays [@ontoclean]. Recent proposals attach contexts to individual statements [@nixon].

Our contribution is practical, and deliberately narrow. We keep each ontology whole, as its own layer over shared records, so that what each one says, and on whose authority, stays visible and can be switched off. The records stay in an ordinary, widely deployed format. We do not offer a logic for integrating ontologies. We offer a rule for composing records, the condition under which that rule is a plain union, and tests that the condition holds in a worked example. Section 2 states the model, sections 3 to 5 work it through and check it, section 6 compares three other uses of it, and section 8 says what it does not establish.

The example is small and informal on purpose: a Christmas dinner, as dictated by the family member who cooks it, typed as it was said, with its inconsistencies intact. Small enough to check exhaustively, it is still a real process with real problems: steps on several days, shared equipment, unstated quantities and a sauce that changes name halfway through.

## 2. The model

### 2.1 Records, groups, entries and layers

A *model* describes one kind of thing (a dish, a step) as a tree of *groups* of fields. A group is *single*, holding at most one entry for a record or for a parent entry, or it is a *list*. A *record* is an identifier, derived deterministically from its kind and its key, so that anyone who names the turkey names the same record without consulting anyone else. An *entry* belongs to one record and one group, may hang under a parent entry, and holds values for some of its group's fields. (In Arches' terms these are resource models, nodegroups, resource instances and tiles [@arches].) We call a record, a single group and a parent together a *slot*: a place where at most one entry belongs.

A *layer* has three parts: a fragment of each model, being the groups and fields it uses and the classes and properties it gives them; a set of entries; and a description of itself, the *Layer record*, which names it, lists the vocabularies it draws on and says what it knows. A layer adds only what its domain knows. The scheduling layer knows how long a step takes and when it starts, in OWL-Time terms [@owltime]; it says nothing about what an ingredient is, which is FoodOn's business [@foodon]. A record exists in a layer only in so far as the layer has an entry for it. Beneath the layers sits a *base* holding each model reduced to its root, an identity and nothing else, and no entries.

A *stack* is a set of layers with a priority order. The order is part of the data, held in the Layer records, not an accident of loading.

### 2.2 Reading a stack

The *reading* of a stack is one composed record for each identifier any layer speaks of, under one composed model. It is formed by a fixed rule.

1. **Models.** The model is the union of the layers' fragments. A field that several layers describe is one field, with the description of the highest layer and the classes of all of them.
2. **Lists.** The entries of a list group are the union of every layer's entries for it.
3. **Slots.** A slot takes the entry of the highest layer that gives it a value. An entry with no values never displaces one with values.

Two points about the rule matter later. The unit that a higher layer replaces is the whole entry, not the field: a layer that speaks at a slot speaks for all of that slot's fields, and none are filled in from below. And the reading is defined on the whole stack. A reading no longer records which layer said what, so reading a reading together with a further layer gives the same result only under conditions, which section 5 tests.

### 2.3 Concordant stacks, and prioritized ones

Two layers *disagree* at a slot if both give it values and the values differ. A stack is *concordant* if no two of its layers disagree anywhere.

::: prop
**Proposition 1 (priority).** In any stack, the reading at a slot is the entry of the highest layer giving it a value, and every list is a union. So the priority order affects the reading only between layers that disagree.
:::

::: prop
**Proposition 2 (union).** The reading of a concordant stack is the union of its layers' entries, equal entries counted once, and is the same under every priority order.
:::

::: prop
**Proposition 3 (off means off).** If a stack is concordant, so is every subset of it; the reading of a subset is contained in the reading of the whole; and whatever the whole has beyond the subset was said by a layer outside the subset. Switching a layer off removes exactly what that layer alone said, and switching one on only adds.
:::

Proposition 1 restates the rule. Proposition 2 follows: at a slot of a concordant stack every layer that gives values gives the same ones, so it does not matter which the rule keeps; and lists are unions already. Proposition 3 follows from Proposition 2, since a union grows with its parts. Under Proposition 2 a set of concordant layers behaves as a grow-only set does in replicated data [@crdt]: layers can be published separately, delivered in any order and installed independently, and two readers with the same layers hold the same records.

A stack that is not concordant is *prioritized*. Its reading is an override, as in inheritance with exceptions, and it is not monotone: switching a layer on can hide a value, and switching one off can bring one back. This is often what is wanted, as when a correction should replace what it corrects. It asks more of the publisher, though. The order must be declared. The overrides should be reported, because a reader of the result cannot see them. And since a union cannot take anything away, removal needs a rule of its own: either an explicit empty entry, or a decision that nothing is ever removed.

Concordance of values does not extend to names. Where two layers describe the same field, each may give it its own property, and the reading carries the highest layer's. In a concordant stack the values of a shared field are the same under every order, but the term for it is not.

### 2.4 What a shared identifier asserts

It is tempting to read a shared identifier as identity: the layers describe the same thing. That is stronger than we can justify, and the linked-data literature records what follows when identity is asserted loosely [@sameas]. In our own example the base calls a record a dish and the recipe-site layer calls it a schema.org Recipe; the planner's step is a P-Plan Step [@pplan] and the recipe site's a HowToStep. A dish and a recipe do not have the same criteria of identity in OntoClean's sense [@ontoclean]: the same recipe is cooked every year, and each year's dish is eaten once.

We therefore take the weaker reading, that of distributed description logics and C-OWL [@ddl; @cowl]. Each layer describes its own domain in its own terms, and the shared identifier is a *correspondence* between the layers' individuals, one to one, of the kind those logics call a domain relation. A layer's class applies to that layer's individual. A composed record sets descriptions of corresponding things side by side; it does not assert that one thing falls under every layer's class. Three consequences follow.

- **Export.** A contextual export, one named graph [@namedgraphs] for each layer, is faithful to the model. A flat export, with every layer's class on one resource, asserts multiple classification, and is sound only where the classes are compatible. In the worked example they are not, as section 5.3 shows. The composed model the reader sees does list every layer's class for a record: that is a display, and should not be exported as identity unchecked.
- **Inference.** Nothing is inferred from one layer's axioms about another layer's values. Where the example derives a value across layers, such as a start time from durations and a serving time, it does so by a stated rule, which is recorded as the value's source.
- **Safety.** A layer adds groups of its own, and under Proposition 3 adding it changes nothing that the other layers' fields hold. That is a structural counterpart to the safe, conservative reuse studied for ontology modules [@modular]. It is a property of the records. We make no claim that the ontologies' axioms extend one another conservatively.

### 2.5 Provenance

Provenance comes at two grains. *Which layer said it* is free: every entry is in a layer, and every layer describes itself. *Why the layer says it* is a design choice. In the worked example every value cites its source: a quotation from the original document; something told since, with its date; a photograph; an external vocabulary, read on a given date; a rule that computes it from other values; or a reading of the original by the modeller, stated as such and open to confirmation. The citation travels with the value and names its layer, using PROV-O's terms [@provo].

## 3. The worked example

The source is a single document, typed during a conversation over Christmas 2026: 35 headings and paragraphs, 839 words in all, with a few later additions from a step-by-step version of the same recipe, three things told afterwards, and eight photographs. From it we built 130 records: 18 dishes and 3 intermediate products (the ham's juices, for one), 40 steps, 48 ingredients, 8 pieces of equipment, 3 book pages and the 10 Layer records. The ten layers are shown in Table 1, in priority order.

| Layer | What it knows | Main vocabularies | Contributes to |
|---|---|---|---:|
| What the original says | the original's own lines, sorted by dish | PROV-O [@provo] | 18 dishes, 40 steps, 48 ingredients, 8 equipment |
| What the planner knows | step numbers, each step's dish and actions | P-Plan [@pplan] | 40 steps |
| What the cook knows | what goes into what | PROV-O, P-Plan | 7 dishes and products |
| What the clock knows | how long, and when | OWL-Time [@owltime] | 15 steps |
| What the kitchen knows | settings and vessels | Wikidata | 18 steps, 7 equipment |
| What a dietitian knows | what each ingredient is | FoodOn [@foodon], USDA FoodData Central | 17 dishes, 26 steps, 47 ingredients |
| What the scales know | the amounts | QUDT | 10 steps |
| What a menu knows | course, diet marks, flavour wheel | Open Gastronomy Standard 0.6 | 18 dishes, 31 steps, 46 ingredients |
| What a recipe site knows | the steps written out, what to use | schema.org | 18 dishes, 40 steps, 48 ingredients, 8 equipment |
| What the book's pages hold | each page's words, picture and links | schema.org | 3 pages |

*Table 1. The ten layers. Each also contributes its own Layer record.*

A reader chooses which layers are on, and the book shows the reading of that stack and nothing else. A field whose only source is a layer that is off is absent, not blank; a record that only an off layer knows of does not exist; and with every layer off there are no records at all. Four features of the example are worth drawing out.

![The layers of one dish, pigs in blankets, as the reader sees them on the back of its page. Each column is a layer; greyed columns are switched off.](docs/article/05-pigs-in-blankets-layers.png)

**The stack is concordant, by construction.** Of its 757 slots, 170 are held by more than one layer. In 154 of those the layers give identical values: a dish's name comes from the original and again from the recipe site. In the other 16 one layer gives the value and the others hold an empty entry, a place to hang their own entries under. In none do two layers give different values. Interpretation is therefore added beside the original and never over it. The original says the ham cooks for "around 2h"; the clock layer holds a duration of two hours, marked approximate, citing those words, in a group of its own.

**Uncertainty is recorded, not resolved.** Where the original gives no quantity, the scales layer holds none. The book is left deliberately as a work in progress, so that a reader can see informal input becoming uncertainty markers and unspecified values rather than invented precision. Where the modeller had to choose (that unheated steps happen on the worktop, for instance), the choice is one of 33 stated readings, each marked for confirmation.

**Layers combine to answer questions none answers alone.** Which oven is busiest twenty minutes before serving, and whether the air fryer can take the overflow, needs the clock layer's times, the kitchen layer's equipment and the cook's knowledge of what goes into what. With all three on, the composed records hold enough for an assistant to answer it; with any one off, they do not, and nothing pretends otherwise.

![The values held for one step, slicing the melon, each beside the layer and source it came from.](docs/article/06-melon-slicing-values.png)

**The book's own pages are records.** The timeline, the equipment list and the shopping list are not hand-built views but Page records in the pages layer, whose items link to the steps, equipment and ingredients they go through. Switching that layer off removes the pages, and every link to them.

## 4. Implementation

![The process as a map, with the white sauce traced from its ingredients to the plate across the layers that know of it.](docs/article/08-process-map-white-sauce.png)

The records are held in the Arches resource-model format [@arches]: each layer is a set of Arches-format graph fragments and tiles, and each composed record is an ordinary Arches resource. The reading is computed by Alizarin, Flax & Teal's open-source library for Arches-compatible knowledge graphs, written in Rust and bound to JavaScript (through WebAssembly in the browser) and to Python. Its layered graphs implement rule 1 of section 2.2, and its composition of a record across layers implements rules 2 and 3: entries are merged by identifier, then each single group is reduced to its highest entry with a value. Extension types handle the values that plain fields cannot: approximate dates and durations, file lists for pictures, and linked text, in which a step's words carry links to the records they mention.

Two details of the implementation bear on the model. Entries in single groups take identifiers derived from their slot, so the same slot has the same identifier in every layer; lists take identifiers from their own layer, so that they add up. And composition reports an override only when it hides a value without replacing it, or when it looks like an accident. An override that replaces one value with another is silent, because in a prioritized stack that is the intent. Concordance therefore has to be checked for directly, as section 5 does, and cannot be inferred from the absence of warnings.

The whole corpus is built into one JSON file of layers, which the published book loads in the browser. It is a single static page: every combination of layers is read on demand from the same data, so the 1,024 combinations need no 1,024 builds. A second build reads the records through Starches, Flax & Teal's static publishing layer for Arches data, and the tests require the two to agree.

The book is published at philtweir.github.io/christmas-dinner, and its source, including the corpus, every layer's build and the checks described next, is public under the AGPL [@book].

## 5. What was checked

Because the example is small, it can be checked exhaustively. The checks are of three kinds: on the book, on the model's propositions, and on whether the layers' classes are compatible.

### 5.1 The book

The book is not published unless all of these hold.

- **Nothing is lost.** With every layer on, the records hold all 839 words of the original, and every value in the corpus cites a source.
- **Every combination reads.** Under each of the 1,024 combinations of the ten layers, every record composes without a warning, and Starches composes exactly the same records.
- **Off means off, on the page.** Under each combination, no page shows a layer that is off, no value cites one, and no Layer record exists for one; with every layer off there are no records.
- **Every page draws, and every link lands.** The 1,024 combinations draw 22,496 pages between them, none with an undefined or missing value, and all 85,696 links between them reach a page that exists under that combination.
- **Derived views follow their layers.** The timeline has exactly the steps that the clock layer places, at the right clock times when serving is moved; the shopping list appears whenever the layers it needs are on; each dish's page has every step of that dish.

### 5.2 The model

These checks are on the propositions of section 2.3, in a script published with the source (*laws.mjs*).

- **Concordance.** No slot is given different values by two layers (the counts are in section 3), and every slot shared between layers has one identifier.
- **Union, and off means off.** For each of the 130 records, and every subset of the layers that hold it, 3,630 stacks in all, the reading is exactly the union of the subset's entries, and is unchanged when the priority order is reversed. Propositions 2 and 3 hold on this data without exception.
- **Models.** Of 458 field descriptions, 285 describe a field that another layer also describes. They agree in everything but the property used for the field, which differs for six fields: a dish's name carries schema.org's term when the recipe-site layer is on, and the book's own otherwise, as section 2.3 expects. The check also found one fault: two layers each define a field called *technique*, in different groups, and the two share an identifier. Every reading is still correct, but it breaks the rule that one identifier is one field, and is to be fixed.
- **Disagreement.** On random stacks of three layers made to disagree, 3,000 in each configuration, the reading changed with the priority order in about seven cases in ten, as Proposition 1 says it must; lists were always the union; and with identifiers derived from slots, reading a reading gave the same result as reading the stack. With identifiers assigned separately in each layer, and a single group nested under another, the implementation left two entries in one slot in 862 of 3,000 stacks. Derived identifiers avoid this; the fault is written up for the library's maintainers.

### 5.3 The layers' classes

Concordance is about values. Two layers can agree on every value and still disagree about what a thing is, and the propositions say nothing about that. So we checked the classes too, with a second script (*classes.mjs*). It gives each record and entry the classes its layers state, adds those implied by the domains and ranges of the properties used and every class above them, and looks for two that are declared disjoint. The axioms are the publishers' own, from PROV-O, OWL-Time, P-Plan, schema.org, the Basic Formal Ontology (BFO) and the Information Artifact Ontology (IAO). We compared two ways of putting the layers together: *flat*, where every layer's statements about an identifier are about one thing, and *one graph each*, the correspondence reading of section 2.4.

| Axioms used | Flat: contradictory things | Flat: combinations affected | One graph each |
|---|---:|---:|---:|
| Published axioms only | 7 steps | 510 of 1,024 | none |
| With four alignments of ours | 7 steps, 18 dishes | 734 of 1,024 | none |

*Table 2. Contradictions between layers, by how the layers are put together.*

**The steps.** The cook's layer says that one thing was derived from another by way of a step, using a PROV-O property whose value is an *Activity*, something that happened. Eight other layers, some or all of them for each step, give it a source, using properties that belong to an *Entity*. PROV-O declares the two disjoint. Each layer is consistent alone, and the fault is ours: the recipe's step is a plan, and what happened in the kitchen is another thing that carries it out, a distinction P-Plan makes with a property of its own [@pplan]. We have left the fault in place and report it, since it is what a modeller working layer by layer would not see.

**The dishes.** The base calls a record a dish and the recipe-site layer calls it a Recipe, as section 2.4 discusses. No published axiom relates our local classes to schema.org's, so nothing contradicts until some are supplied. With four alignments to BFO and IAO, chiefly that a dish is a material thing and a creative work is information, all eighteen dishes are contradictory in the flat reading. The alignments are ours and no domain expert has reviewed them. They show what the check would do with reviewed ones, not that schema.org is wrong about recipes.

The check covers one kind of contradiction and is not a full reasoner: it uses named classes, domains, ranges and declared disjointness only, so finding nothing would not prove the layers compatible. Even so, it shows that the choice in section 2.4 has consequences. Mending the steps would remove the first contradiction, but a flat graph would have hidden it among the layers' other statements, where the check names the layers, the record and the axiom.

### 5.4 What the checks show

These are properties of one example and of one implementation, not proofs about the approach. They do show that the model's claims can be made strict enough to test: that a layer can be switched off without disturbing the rest is checked, not assumed.

## 6. The same model, layered otherwise

The Christmas dinner divides its records by *domain*. Three other projects of ours divide records by *source*, by *scope* and by *owner*, on the same model and the same Alizarin rules. They show both regimes of section 2.3, and together they suggest that a layer is a general unit of authority over shared records, not something peculiar to ontologies.

**By source: Gréasán.** Gréasán [@greasan] is an offline dictionary of Irish and Scottish Gaelic, on models aligned with OntoLex-Lemon. Each openly licensed source is a layer: a dictionary, an etymological dictionary, place names, morphology, example sentences. A reader installs the layers they want, and a record is one record across them: a concept takes its label from the dictionary layer and its etymology and cognates from the etymological one, without either source being edited. The design is the Christmas dinner's, in that each layer is meant to bring only the groups it fills, and the app reads the union of the models of the layers that hold a record. As built at the time of writing, most layers ship the whole shared model, so the union does no work for them. The exception shows the intent: one layer adds a group for a noun's forms, and a function that computes them on the device from the noun's grammatical class. The stack is prioritized. A later layer's entry replaces an earlier one's, lists add up, and a layer that retracts something must say so with an empty entry. Each layer carries a Layer record, and the catalogue of layers that can be installed is itself a layer, which an installed layer's own record overrides. Gréasán's layers have been composed in this way since July 2026; its composition is under a review of its own as we write, and we describe it here only in outline.

**By scope: cairn-world.** cairn-world [@cairnworld] keeps a tabletop role-playing world as plain CSV files and publishes it as a static site, on a small subset of the CIDOC CRM, with the site's sections taken from the CRM class hierarchy. Its layers have been composed with Alizarin since October 2026. A General layer holds the game's rules, adapted from *Cairn* [@cairn]; a universe sits on General, an era on its universe, and a campaign on the universes or eras it is set in. The stack is prioritized on purpose, since a campaign must be able to say that a town has burned. An upper layer replaces single values and adds to lists, and nothing is ever removed: to end an alliance, a campaign records an event. The demands of section 2.3 are met in the build. The order comes from the data, links may only point down the stack, every layer carries its own rights statement, and the build reports what each layer changes in each entry. A closed view adds who may see what, and from when: grants to people and groups against a clock of play sessions, which only ever widen. An author's edits in the browser are a further layer, read by the same rule and merged into the view's layer later.

**By owner: BRACE.** BRACE is a proof of concept for a city's resilience graph, built on cairn-world's engine with synthetic sample data for a demonstration city, in English and Irish. Each organization publishes its own layer (an asset register, a relief network's keyholders, a hazard office's flood footprints, an insurer's policies), and the owners' layers are peers: an incident view, such as a flood drill, composes those it names. A building is then one record holding the council's fields and the relief network's keyholders. Peers have no order that could settle a disagreement, so BRACE makes concordance a rule: a slot may be written by only one layer, a group of fields given to one owner may be written by no other, and a breach fails the build. Proposition 2 then applies, and a test confirms it: the built files are byte-identical whatever the order in which the owners are taken. Access is enforced by absence. Each owner publishes an open layer and a closed one, sharing agreements between organizations become grants, a closed layer's data is written only into the outputs of those granted it, and that is checked by searching the built files themselves.

| | Christmas dinner | Gréasán | cairn-world | BRACE |
|---|---|---|---|---|
| Layers divide records by | domain | source | scope | owner |
| Regime | concordant, checked | prioritized | prioritized, audited | concordant, by rule |
| Layers relate as | one ordered stack | a base, then what is installed | a stack for each view | peers, named by each incident |
| A layer brings to the model | groups and fields of its own | its own groups, by design; so far one layer's, computed | which models a text may link to | nothing: shared models |
| To remove a value | never needed | an explicit empty entry | never: record an event | never |
| The layer itself | a Layer record | a Layer record, in a layered catalogue | the universe, era or campaign entry | a dataset entry, with a lifecycle state |
| A layer is off when | the reader switches it off | not installed, or hidden | the view does not stand on it | no grant covers it |
| Access over time | none | none | grants against a clock of sessions | grants as slices, absent from others' files |
| Provenance | per value | per source | rights per layer; an audit of changes | rights per layer |
| A reader's own additions | things told since, dated | a layer on the device | edits, a layer in the browser | as cairn-world |
| Delivered as | one static page | an offline app; layers downloaded | a static site | a static site per group |
| Checked by | every combination and subset | under review | identical rebuilds | order and absence tests |

*Table 3. Four uses of the model, and what each exercises.*

Read across, the table separates what is common from what each setting adds. All four rest on the same three things: a shared identifier for a record across layers, one reading rule, and a layer that is itself described. Two are concordant, one by construction and one by rule, and have the guarantees of Propositions 2 and 3. Two are prioritized, and have instead to manage order, audit and removal. What the Christmas dinner adds is layers that bring their own fields, each in the terms of its own vocabularies; provenance at the level of the single value; and a reader free to switch any combination of layers, with every combination checked.

## 7. Related work

**Contexts and distributed logics.** That a statement holds *in a context* is an old idea. McCarthy proposed contexts as formal objects [@mccarthy], and Guha's microtheories gave Cyc a working form of them [@guha]. Distributed description logics [@ddl] and C-OWL [@cowl] keep each ontology local, with its own domain, and relate the domains by explicit bridge rules and correspondences between individuals. Our shared identifier is the simplest such correspondence, one to one and declared by construction. We use no bridge rules between classes, and so draw no inferences across layers. Contextualized Knowledge Repositories go much further: they reason within and across contexts, and allow a local context a justified exception to a shared axiom [@ckr]. The check of section 5.3 is elementary beside them, and they are where a fuller treatment of disagreement should start. Ribière and Dieng-Kuntz's viewpoint model let several experts build one ontology while keeping their viewpoints distinct [@ribiere]; our layers are viewpoints over records, not over the ontology.

**Modules and extensions.** The CIDOC CRM handles breadth with a family of harmonized extensions (CRMsci, CRMinf, CRMdig, CRMarchaeo and others) over a common core [@doerr]. That is layering at the level of the ontology; we apply it at the level of the record, so that each record can be read with or without each extension. Work on modular reuse asks when one ontology can import another's terms without changing their meaning [@modular]. Proposition 3 is the analogous guarantee for data, and a much weaker one. Where separately made ontologies are aligned, work on alignment repair detects and removes mappings with unwanted consequences [@conservativity], and SSSOM gives mappings a shared format that records where they came from [@sssom]. Our four alignments are a toy case of what both address.

**Identity.** OntoClean separates rigid types from the roles a thing plays [@ontoclean]. Many of our layers describe roles (an ingredient, a scheduled step, a menu item), which is why they sit together easily; where a layer's class is not a role of the base's thing, as with a dish and a recipe, the correspondence reading of section 2.4 is needed. The analysis of *owl:sameAs* in linked data [@sameas] is the standing warning against the stronger reading.

**Graphs, statements and provenance.** Named graphs [@namedgraphs] and RDF 1.2's statements about statements give the Semantic Web provenance by graph and by triple. A layer corresponds to a named graph, and the reading of a concordant stack to the merge of its graphs. Units between the triple and the graph are not new either: RDF molecules [@molecules], proposed for tracing provenance, and minimum self-contained graphs [@msg], proposed for signing, are the smallest parts into which a graph can be split without losing what its blank nodes hold together. An entry is a unit of about that size, but its bounds come from the model and not from the shape of the data, and it belongs to a group with a cardinality. That is what lets a stack tell two values from a disagreement, which a merge of graphs alone cannot. Nixon, Presutti, Ringwald and Schimmenti propose multidimensional knowledge graphs for cultural heritage metadata, attaching contexts to individual statements and selecting among them with constraint operators [@nixon]; Minster, Zhitomirsky-Geffet and Kizhner build multi-viewpoint knowledge graphs for minority cultural heritage [@minster]. We share their aim of keeping each source's view intact. We differ in granularity, since our unit is a whole layer, not a statement's context, and in medium: we compose records in the Arches format rather than querying RDF, and the switching is in front of the reader.

**Layers elsewhere.** The nearest working relative we know of is OpenUSD, the scene description used in film and 3D design [@usd]. A scene is composed from an ordered stack of layers. Each attribute takes its value from the strongest layer that gives one, lists are combined by edits, a layer can block a weaker layer's value or be muted, and one object can have several schemas applied to it. That is our prioritized regime in a mature form, with a finer unit of override: the attribute, not the entry. Neither ordered layers nor switching them off is new with us, then. Our records differ in three ways. One unit, the entry, carries cardinality, provenance and override together; the layers' terms come from published ontologies, so that what they say a thing is can be compared, as in section 5.3; and we state and test a condition under which the order of the layers does not matter.

Superimposed information, in the database literature, is a layer of new information placed over existing sources and referring into them [@superimposed]. Replicated data types explain why a union of independently published parts converges, and why an override needs an order [@crdt]. Product knowledge graphs for everyday activities, such as ProductKG [@productkg], point at what a fuller version of our example would need: links from ingredients to the products actually bought.

## 8. Limitations and next steps

**The correspondences are asserted, not checked.** One modeller decided, record by record, that each layer's individual corresponds to the base's. Section 5.3 tests what follows if a correspondence is taken for identity, and only for one kind of contradiction. Nothing tests whether the correspondences are right, and no full reasoner has been run over the layers.

**Concordance was arranged.** The example's layers were written by one hand, to fit together. Independent sources will disagree, and then the choice is BRACE's, to forbid the overlap, or cairn-world's, to order and audit it. We have not shown how a reader should be shown a real disagreement between authorities, beyond one value winning.

**The prioritized regime is less settled than the concordant one.** The unit of override is the whole entry, which suits a correction and not a partial amendment. A second reader for layers of this kind, which stacks them at query time instead of composing them beforehand, applied a coarser rule by default, replacing a whole list where composition adds to it; the two agree only for some shapes of layer, a layer must now declare which rule it follows, and that reader's own design notes call the arrangement provisional. Until one rule is settled, layers that are to be stacked by more than one reader should be concordant, or composed before they are published.

**The example and its implementation have known faults.** The identifier shared by two fields, the nested single group under separately assigned identifiers, and the steps that are both plan and event are described in section 5. The local vocabularies used for the plan and the kitchen sit under placeholder namespaces, and the mappings to external vocabularies have been checked by hand, not by an expert in each domain. The book loads the whole corpus and composition engine in the browser; that suits a static page, but a larger collection would compose on a server.

Next, we intend to apply the same structure where it matters more than at Christmas: in urban resilience, bringing domain layers to BRACE's owner layers, so that an owner's record of an asset can be read with or without external evidence about its materials or hazards; and in cultural heritage, where a record's interpretive layers have different authorities. Both need the two things this paper lacks: a check of the correspondences themselves, and a settled rule for disagreement. A smaller step comes first. The check of section 5.3 is quick enough to run as a reader switches layers, so the book could say, when two layers disagree about what a thing is, which they are and why; and a set of alignments could itself be a layer, with an author and a reason, to be switched on or off like any other.

## Acknowledgements

Thanks above all to the cook, who knew all of this before we started, and who agreed to its being written up. Thanks to Stuart Marshall and the others who have contributed to and tested Alizarin. The implementation and this paper were developed with Anthropic's Claude models: Fable 5.2, Opus 5.6 and Opus 5.5.

::: references
- @mccarthy: J. McCarthy. Notes on formalizing context. *IJCAI 1993*.
- @guha: R. V. Guha. *Contexts: a formalization and some applications*. PhD thesis, Stanford University, 1991.
- @cowl: P. Bouquet, F. Giunchiglia, F. van Harmelen, L. Serafini and H. Stuckenschmidt. C-OWL: Contextualizing ontologies. *ISWC 2003*, LNCS 2870, 164–179.
- @ddl: A. Borgida and L. Serafini. Distributed description logics: assimilating information from peer sources. *Journal on Data Semantics I*, LNCS 2800, 2003, 153–184.
- @ckr: L. Bozzato, T. Eiter and L. Serafini. Enhancing context knowledge repositories with justifiable exceptions. *Artificial Intelligence* 257, 2018, 72–126.
- @conservativity: A. Solimando, E. Jiménez-Ruiz and G. Guerrini. Minimizing conservativity violations in ontology alignments: algorithms and evaluation. *Knowledge and Information Systems* 51(3), 2017, 775–819.
- @sssom: N. Matentzoglu et al. A Simple Standard for Sharing Ontological Mappings (SSSOM). *Database* 2022, baac035.
- @doerr: M. Doerr. The CIDOC Conceptual Reference Module: an ontological approach to semantic interoperability of metadata. *AI Magazine* 24(3), 2003, 75–92.
- @ontoclean: N. Guarino and C. Welty. Evaluating ontological decisions with OntoClean. *Communications of the ACM* 45(2), 2002, 61–65.
- @nixon: L. Nixon, V. Presutti, C. Ringwald and A. Schimmenti. Preserving contextual information in cultural heritage metadata through multidimensional knowledge graphs. *SWODCH 2026*, ISWC 2026. arXiv:2609.07695.
- @arches: Arches: an open-source data management platform for the heritage field. archesproject.org.
- @owltime: S. Cox and C. Little (eds). Time Ontology in OWL. W3C Recommendation, 19 October 2017.
- @foodon: D. M. Dooley et al. FoodOn: a harmonized food ontology to increase global food traceability, quality control and data integration. *npj Science of Food* 2, 23, 2018.
- @crdt: M. Shapiro, N. Preguiça, C. Baquero and M. Zawirski. Conflict-free replicated data types. *SSS 2011*, LNCS 6976, 386–400.
- @sameas: H. Halpin, P. J. Hayes, J. P. McCusker, D. L. McGuinness and H. S. Thompson. When owl:sameAs isn't the same: an analysis of identity in linked data. *ISWC 2010*, LNCS 6496, 305–320.
- @pplan: D. Garijo and Y. Gil. Augmenting PROV with plans in P-PLAN: scientific processes as linked data. *LISC 2012*, CEUR-WS 951.
- @namedgraphs: J. J. Carroll, C. Bizer, P. Hayes and P. Stickler. Named graphs, provenance and trust. *WWW 2005*, 613–622.
- @modular: B. Cuenca Grau, I. Horrocks, Y. Kazakov and U. Sattler. Modular reuse of ontologies: theory and practice. *Journal of Artificial Intelligence Research* 31, 2008, 273–318.
- @provo: T. Lebo, S. Sahoo and D. McGuinness (eds). PROV-O: The PROV Ontology. W3C Recommendation, 30 April 2013.
- @book: The Meaning of Christmas Dinner: source, corpus and checks. github.com/philtweir/christmas-dinner.
- @greasan: Gréasán: an offline Goidelic dictionary from layered open sources. github.com/flaxandteal/greasan.
- @cairnworld: cairn-world: a campaign world as layered Arches records. github.com/philtweir/cairn-world.
- @cairn: Y. Gal. *Cairn*, 2nd edition. cairnrpg.com, 2024. CC BY-SA 4.0.
- @ribiere: C. Ribière and R. Dieng-Kuntz. A viewpoint model for cooperative building of an ontology. *ICCS 2002*, LNCS 2393, 220–234.
- @minster: H. Minster, M. Zhitomirsky-Geffet and I. Kizhner. Multi-viewpoint knowledge graphs for minority cultural heritage. *Information Research* 31, iConference 2026.
- @superimposed: D. Maier and L. Delcambre. Superimposed information for the Internet. *WebDB 1999*, 1–9.
- @usd: OpenUSD: terms and concepts. openusd.org/release/glossary.html. See also Alliance for OpenUSD, *OpenUSD Core Specification* 1.0, December 2025.
- @molecules: L. Ding, T. Finin, Y. Peng, P. Pinheiro da Silva and D. L. McGuinness. Tracking RDF graph provenance using RDF molecules. Technical report TR-CS-05-06, University of Maryland, Baltimore County, 2005.
- @msg: G. Tummarello, C. Morbidoni, P. Puliti and F. Piazza. Signing individual fragments of an RDF graph. *WWW 2005*, special interest tracks and posters, 1020–1021.
- @productkg: M. Kümpel and M. Beetz. ProductKG: a product knowledge graph for user assistance in daily activities. *JOWO 2023*, Sherbrooke, Québec.
:::
