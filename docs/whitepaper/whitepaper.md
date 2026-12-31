---
title: Layered Records
subtitle: Switchable knowledge graph layers beyond ontological identity
author: Phil Weir
org: Flax & Teal Limited
date: December 2026
version: Version 0.3
doi: doi.org/10.5281/zenodo.25826952
licence: CC BY 4.0
---

::: abstract
**Abstract.** A record of a real process rarely belongs to one domain. A resource can be an ingredient, a set of nutrients and a part of a regional tradition, and each of those has its own ontology. We describe *layered records*: shared record identifiers over which each ontology lays its own layer of fields, values and sources, so that a reader can switch any layer on or off. We give the idea a small formal basis. A layer is a set of entries on shared identifiers, and a stack of layers is read by one fixed rule. When no two layers disagree on a single-valued group of fields, the reading is the union of the layers, whatever their order, and switching a layer off removes exactly what that layer alone said. Where layers do disagree, the reading is an override by priority, and those guarantees go. A shared identifier gathers the layers' descriptions into a *bundle*, and is not a claim of identity. How each layer's individual relates to the base's is stated, model by model, and the layers that state identity form a subset whose claim can be tested against published axioms. We work the model through an informally dictated recipe of eighteen dishes, built with the open-source Alizarin libraries on records in the Arches format; its ten layers meet the condition for a union, checked under all 1,024 combinations. Agreeing on every value, some layers still disagree about what a thing is: merged into one graph, they contradict the published axioms of PROV-O under 510 of those combinations. Stating two relations other than identity, out of 36, removes every contradiction the check finds. We set the model beside three other uses of it, layered by source, by scope and by owner, and say what remains ungrounded.
:::

## 1. Introduction

Organizations usually adopt one ontology at a time. They choose a model for their domain, map data into it and gain a shared vocabulary. What they do not gain is what other domains know about the same things: the building material that is also the subject of new research, or the ingredient that is also an allergen.

Two routes are common. One is to merge the descriptions into a single graph, so that a resource carries every domain's classes and properties. This is convenient, but it asserts that all the descriptions are of one individual, and the linked-data literature documents what follows when identity is asserted loosely [@sameas; @raad]. The other is to keep each description in its own context and relate the contexts by explicit mappings [@mccarthy; @guha; @ddl; @cowl]. This is sounder, but asks more of publishers and leaves open what a reader should be shown.

We describe a practical position between the two. Each ontology contributes a *layer* over shared record identifiers. Layers are composed by a fixed rule, and can be switched on or off by the reader. A shared identifier brings descriptions together without asserting that they describe one individual; where identity is meant, it is stated, and can be tested. The paper contributes:

1. a model of layered records, with the condition under which reading a stack of layers is a plain union (section 2);
2. an account of identity across layers, in which each layer's relation to a common base is stated for each model, and the layers claiming identity form a subset that axioms can refute (section 3);
3. a worked example, checked exhaustively over every combination of its layers (sections 4 to 6); and
4. a comparison with three other systems that divide records by source, scope and owner, using the same composition rule (section 7).

We do not offer a logic for integrating ontologies, and the axioms we test are a small part of what a full reasoner would use. Section 9 sets out these limits.

## 2. Layered records

### 2.1 Records, entries and layers

A *model* describes one kind of thing as a tree of *groups* of fields. A group is *single*, holding at most one entry for a record or for a parent entry, or it is a *list*. A *record* is an identifier, derived deterministically from its model and its key, so that independent parties using the same key arrive at the same identifier. An *entry* belongs to one record and one group, may hang under a parent entry, and holds values for some of its group's fields. (In Arches these are resource models, nodegroups, resource instances and tiles [@arches].) A record, a single group and a parent together make a *slot*, where at most one entry belongs.

A *layer* has three parts: a fragment of each model it uses, with the classes and properties it gives to that fragment; a set of entries; and a *Layer record* that describes the layer itself. A layer adds only what its domain knows. A scheduling layer says how long a step takes, in the terms of OWL-Time [@owltime], and nothing about what an ingredient is, which is the business of FoodOn [@foodon].

Beneath the layers is a *base*. It reduces each model to its root, with a class that says what kind of thing a record of that model stands for, and holds no entries. A *stack* is a base and a set of layers with a declared priority order.

### 2.2 Reading a stack

The *reading* of a stack is one composed record for each identifier that any layer speaks of, under one composed model. It is formed by three rules.

1. **Models.** The composed model is the union of the layers' fragments. A field described by several layers is one field, with the description of the highest layer and the classes of all of them.
2. **Lists.** The entries of a list group are the union of every layer's entries for it.
3. **Slots.** A slot takes the entry of the highest layer that gives it a value. An entry with no values never displaces one with values.

The unit of replacement is the entry, not the field: a layer that speaks at a slot speaks for all of that slot's fields. The reading does not itself record which layer said what, so anything that depends on the layers, as section 3 does, must be computed from the stack.

### 2.3 Concordant and prioritized stacks

Two layers *disagree* at a slot if both give it values and the values differ. A stack is *concordant* if no two of its layers disagree anywhere, and *prioritized* otherwise.

::: prop
**Proposition 1 (priority).** In any stack, the reading at a slot is the entry of the highest layer giving it a value, and every list is a union. The priority order therefore affects the values read only where layers disagree.
:::

::: prop
**Proposition 2 (union).** The reading of a concordant stack is the union of its layers' entries, equal entries counted once, and has the same values under every priority order.
:::

::: prop
**Proposition 3 (removal).** Every subset of a concordant stack is concordant, and its reading is contained in the reading of the whole. Switching a layer off removes exactly what that layer alone said.
:::

Proposition 1 restates the rule. For Proposition 2, every layer that gives a value at a slot of a concordant stack gives the same one, so it does not matter which is kept, and lists are unions already. Proposition 3 follows, since a union grows with its parts. A set of concordant layers thus behaves like a grow-only replicated set [@crdt]: layers can be published separately and installed in any order, and readers with the same layers hold the same entries.

A prioritized stack is an override, as in inheritance with exceptions, and is not monotone: switching a layer on can hide a value. That is often wanted, as when a correction replaces what it corrects, but it asks more of the publisher. The order must be declared, overrides should be reported, and removing a value needs a convention of its own, since a union cannot take anything away.

Concordance concerns values, not terms. Where two layers give one field different properties, the reading carries the higher layer's, even in a concordant stack.

### 2.4 Provenance

Provenance has two grains. *Which layer said it* follows from the structure, since every entry belongs to a layer that describes itself. *Why the layer says it* is a design choice. In the worked example every value cites a source, in PROV-O's terms [@provo]: a passage of the original document, a later statement with its date, a photograph, an external vocabulary, a rule that computes it, or an interpretation by the modeller, marked as open to confirmation.

## 3. Identity across layers

### 3.1 Why share an identifier?

If layers may describe different individuals, it is fair to ask why they share an identifier at all. Ordinary usage suggests an answer. "The turkey had feathers" and "the turkey has dairy in it" are both easily understood of one Christmas dinner, although the bird and the dish are different things with different properties. One name can carry predicates suited to different but related things, a phenomenon studied in linguistics as *copredication* [@copredication]. People gather what they know under such names, and a record identifier derived from a name inherits the habit. We take this as a reason to gather descriptions under one identifier, and not as evidence that they describe one individual. What the descriptions have to do with one another must then be said.

### 3.2 Bundles and stated relations

Let *S* be a stack with base *B*. For a record *r* of model *m*, write *B*(*r*) for the individual that the base's record stands for, and *L*(*r*) for the individual that layer *L* describes under the same identifier, whenever *L* has an entry for *r* or refers to it.

::: prop
**Definition 1 (bundle).** The *record bundle* of *r* is *B*(*r*) together with every *L*(*r*). The *model bundle* of *m* is the base's root for *m* together with every layer's fragment of it. Belonging to one bundle asserts nothing about whether its members are identical.
:::

::: prop
**Definition 2 (relation map).** A *relation map* for *S* is a partial function ρ that takes a layer and a model to a property. If ρ(*L*, *m*) = *p*, then *L*(*r*) *p* *B*(*r*) holds for every record *r* of *m* that *L* speaks of. If ρ(*L*, *m*) is undefined, the relation is *unstated*, and nothing follows.
:::

::: prop
**Definition 3 (identity subset).** The *identity subset* of *S* for *m* is the base and every layer *L* for which ρ(*L*, *m*) is `owl:sameAs`.
:::

(A bundle here is not PROV-O's *Bundle*, a named set of provenance descriptions, which is closer to our layer.)

Three features of the definitions matter in practice. The map is stated on the model bundle but speaks of individuals: `owl:sameAs` between a layer's dish and the base's gives one individual both classes, and does not make the classes equivalent. Every relation runs to the base, so two layers with relations other than identity are not thereby related to each other, unless the axioms of those properties say so. And the map belongs to the stack, not to the layer, because a layer cannot know how a given base uses its classes: two registers may both use a class for persons, one for people and the other for mentions of people in documents, and a layer that can be identified with the first cannot be identified with the second.

### 3.3 Testing a claim of identity

If the layers of an identity subset describe one individual, their classes all apply to it. For a record *r*, take the class the base gives it, the classes stated by the layers in the subset, those implied by the domains and ranges of the properties they use, and every superclass of these under a fixed set of axioms. The claim of identity is *refuted* at *r* if two of the resulting classes are declared disjoint.

::: prop
**Proposition 4 (monotonicity of refutation).** If a claim of identity is refuted at *r* for a set of layers, it is refuted at *r* for every larger set. If it is not refuted for a set, it is not refuted for any part of that set.
:::

Adding a layer can only add classes, and the axioms are fixed, so a disjoint pair once present remains; the second statement is the contrapositive of the first. A reader who switches layers off therefore never introduces a contradiction, and each refutation can be reported by the smallest sets of layers that produce it.

The test is one-sided. It can refute a claim of identity but not establish one, and it is only as strong as the axioms supplied: where the base's class is not related to any published ontology, little can be refuted. Nor can it choose the map. There may be several maximal sets of layers that are not refuted, and which of them holds the base's individual is a matter of what the base means.

### 3.4 Consequences

**Merging and separation are two ends of one scale.** A *flat* merge, with every layer's statements on one resource, is the case where ρ is `owl:sameAs` throughout. One named graph for each layer [@namedgraphs], with no relations between them, is the case where ρ is nowhere defined. The identity subset lies between, chosen for each model.

**Export.** Layers in the identity subset may share one resource. Every other layer's individual needs a resource of its own, linked to the base's by the stated property if there is one. The composed record of section 2.2 is a display of a bundle, and should not be exported as one resource unless the subset covers it.

**Inference.** Axioms may be applied jointly within an identity subset. Outside it, one layer's axioms license no conclusion about another layer's individual except through the stated property.

**Agreement.** Rule 3 of section 2.2 compares values by slot, whatever the relation between the layers. Two layers that describe different individuals and give a slot different values do not contradict each other, and one that gives the same value does not corroborate the other. Slots shared across the boundary of an identity subset should therefore be reported, or kept in separate groups.

## 4. A worked example

The source is a family's recipe for a Christmas dinner of eighteen dishes, dictated informally by the person who cooks it: 839 words, with a few later additions and eight photographs. It is small enough to check exhaustively, and still describes a real process, with steps over several days, shared equipment, unstated quantities and inconsistent names. From it we built 130 records in six models: 18 dishes and 3 intermediate products, 40 steps, 48 ingredients, 8 pieces of equipment, 3 pages and 10 Layer records. Table 1 lists the layers in priority order.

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

A reader chooses which layers are on, and the published book shows the reading of that stack and nothing else. With every layer off there are no records.

![The layers of one dish, pigs in blankets, as the reader sees them. Each column is a layer; greyed columns are switched off.](docs/article/05-pigs-in-blankets-layers.png)

**Interpretation is added beside the source.** The original says that the ham cooks for "around 2h". The clock layer holds a duration of two hours, marked approximate and citing those words, in a group of its own. Where the original gives no quantity, none is recorded, and the modeller's 33 interpretations are each marked for confirmation. As a result the stack is concordant. Of its 757 slots, 170 are held by more than one layer: in 154 the layers give identical values, and in 16 one layer gives the value and the others an empty entry.

![The values held for one step, each beside the layer and source it came from.](docs/article/06-melon-slicing-values.png)

**Layers combine.** Which equipment is in use shortly before serving can be answered only from the clock layer's times and the kitchen layer's equipment together, and to say for which dish needs the planner's layer as well. Views that depend on several layers, such as the timeline and the shopping list, are themselves records, in a layer of their own.

**The relation map has 36 entries,** one for each layer and model where the layer describes or refers to that model's records. We propose `owl:sameAs` for 34 of them. The other two are:

- **the recipe-site layer, for dishes.** It describes a schema.org Recipe, which can be cooked every year, where the base's record is a dish, eaten once. In OntoClean's terms the two have different criteria of identity [@ontoclean]. We use a placeholder property, not having settled on a published one.
- **the cook's layer, for steps.** It refers to a step as the activity by which one thing was made from another, where the base's record is a step of a plan. P-Plan's `correspondsToStep` relates an activity to the step it carries out [@pplan].

## 5. Implementation

![The process as a map, with the white sauce traced from its ingredients to the plate across the layers that know of it.](docs/article/08-process-map-white-sauce.png)

The records are held in the Arches resource-model format [@arches]: each layer is a set of Arches graph fragments and tiles, and each composed record is an ordinary Arches resource. Composition is by Alizarin, Flax & Teal's open-source library for Arches-compatible knowledge graphs, written in Rust with bindings for JavaScript and Python. Its layered graphs implement rule 1 of section 2.2, and its composition of resources implements rules 2 and 3.

Two details bear on the model. Entries in single groups take identifiers derived from their slot, so that a slot has one identifier in every layer, while entries in lists take identifiers from their own layer, so that they accumulate. And composition does not report an override that replaces one value with another, since in a prioritized stack that is intended. Concordance must therefore be checked for directly.

The relation map and the test of section 3.3 are not yet part of Alizarin. They are implemented here as a script over the uncomposed layers, with the map supplied beside the corpus.

The corpus is built into a single file of layers, and the published book is a static page that composes any combination of them in the browser. The book, the corpus and every check described next are public under the AGPL [@book].

## 6. Checks

### 6.1 The published book

The book is published only if all of the following hold.

- **Completeness.** With every layer on, the records hold all 839 words of the original, and every value cites a source.
- **Composition.** Under each of the 1,024 combinations of layers, every record composes without a warning, and a second publishing tool, Starches, produces the same records.
- **Removal.** Under each combination, no page shows a layer that is off and no value cites one.
- **Links.** Across the 22,496 pages drawn under all combinations, none has a missing value, and all 85,696 internal links reach a page that exists under that combination.

### 6.2 Reading a stack

A script (*laws.mjs*) tests the propositions of section 2.3 on the corpus. No slot is given different values by two layers. For each record and every subset of the layers that hold it, 3,630 stacks in all, the reading is exactly the union of the subset's entries, and is unchanged when the priority order is reversed. Where layers describe the same field, they agree in everything but its property, which differs for six fields, as section 2.3 allows.

On random stacks made to disagree, the reading changed with the priority order in about seven cases in ten, and lists were always unions. The script also found two faults that do not affect the readings of the corpus: two fields that share an identifier, and a case in which the library leaves two entries in one slot when nested entries are not given derived identifiers.

### 6.3 Identity

A second script (*classes.mjs*) applies the test of section 3.3, with the axioms published for PROV-O, OWL-Time, P-Plan, schema.org, the Basic Formal Ontology (BFO) and the Information Artifact Ontology (IAO). None of these relates to the corpus's local classes. To give the base's kinds some content, we ran the test again with four alignments of our own to BFO and IAO, the most important being that a dish is a material entity and a creative work is information.

| Relation to the base | Records refuted, published axioms | With our alignments | Combinations of layers affected |
|---|---:|---:|---:|
| `owl:sameAs` throughout (flat) | 7 steps | 7 steps, 18 dishes | 510; 734 with alignments |
| The proposed map | none | none | none |
| Unstated throughout (one graph each) | none | none | none |

*Table 2. Claims of identity refuted, by how the layers are related to the base. Combinations are out of 1,024.*

**Steps.** The cook's layer refers to seven steps through PROV-O's `hadActivity`, which makes them Activities. Other layers give the same steps a source, using properties that make them Entities, and PROV-O declares the two classes disjoint. Each layer is consistent alone. There are two maximal sets of layers that are not refuted: every layer but the cook's, and the cook's with the pages layer, which only links to steps. The axioms do not say which set describes the base's step; the map does.

**Dishes.** With the alignments, identifying the recipe-site layer's Recipe with the base's dish is refuted for all eighteen dishes. The other five layers form the only maximal set that is not. Without the alignments nothing is refuted, although the identification is no better founded. This is the practical weight of the condition in section 3.3: a base whose kinds are undefined makes every claim of identity look safe.

**Shared slots.** The recipe-site layer and the layers it is not identified with share one slot for each of the eighteen dishes, its name. The values are equal, so the stack is concordant, but the name of a dish and the name of its recipe have been merged. The check of values alone does not show this.

### 6.4 What the checks establish

The results concern one corpus and one implementation. They show that the model's claims are precise enough to test, that concordance of values does not imply compatibility of classes, and that for this corpus a small number of stated relations accounts for every incompatibility the test can find. They do not show that the 34 claims of identity are true.

## 7. Other divisions of a record

The worked example divides its records by domain. Three other systems of ours divide records by source, scope and owner, using Alizarin's composition rule. None of them yet states a relation map, so we compare them only on the terms of section 2.

**By source.** Gréasán [@greasan] is an offline dictionary of Irish and Scottish Gaelic, in which each openly licensed source is a layer: a dictionary, an etymological dictionary, place names, morphology and examples. A concept takes its label from one layer and its etymology from another, without either source being edited. Its stack is prioritized, and a layer retracts a value with an explicit empty entry.

**By scope.** cairn-world [@cairnworld] publishes a role-playing game's setting, with rules adapted from *Cairn* [@cairn], in general, universe, era and campaign layers. A narrower layer may override a broader one, so the stack is prioritized by design. The build reports what each layer changes, and nothing is removed: a change of circumstance is recorded as an event.

**By owner.** BRACE is a proof of concept for a city's resilience graph, with synthetic data. Each organization publishes its own layer, and a view for an incident composes the layers it names. Owners are peers, with no order that could settle a disagreement, so concordance is enforced: only one layer may write to a slot, and a breach fails the build. The built files are identical whatever the order in which owners are taken, as Proposition 2 requires.

| | Worked example | Gréasán | cairn-world | BRACE |
|---|---|---|---|---|
| Layers divide records by | domain | source | scope | owner |
| Regime | concordant, checked | prioritized | prioritized, audited | concordant, enforced |
| Layers relate as | one ordered stack | a base and what is installed | a stack for each view | peers, named by each view |
| To remove a value | not needed | explicit empty entry | not done: record an event | not done |
| A layer is absent when | the reader switches it off | not installed, or hidden | the view does not use it | no grant covers it |
| Provenance | each value | each source | rights for each layer; audit of changes | rights for each layer |

*Table 3. Four uses of the composition rule.*

All four rest on a shared identifier, one reading rule and layers that are themselves described. The two concordant systems have the guarantees of Propositions 2 and 3. The two prioritized ones have instead to manage order, audit and removal. The worked example is the one in which layers bring vocabularies of their own, and so the one in which section 3 is most needed.

## 8. Related work

**Identity in linked data.** Halpin et al. showed that `owl:sameAs` is widely used for weaker relations [@sameas], and Raad et al. survey the responses [@raad]. Several make identity relative to a context. Beek et al. define it by a chosen set of properties [@beek]. Scientific lenses switch sets of equivalences on or off according to a user's purpose [@lenses]. Lenticular Lenses [@lenticular], the closest work to section 3 that we know of, record links with their method, evidence and acceptance, and combine sets of them by union, intersection, difference and composition. These approaches chiefly find or select links between records of the same sort of thing in different datasets. Ours starts from identifiers that are already shared, states the relation once for each layer and model, admits relations other than equivalence, and tests claims of identity against class axioms. Each element has precedents. We have not found the combination elsewhere, though our search was not systematic.

**Contexts and distributed logics.** McCarthy proposed contexts as formal objects [@mccarthy], and Guha developed them for Cyc [@guha]. Distributed description logics [@ddl] and C-OWL [@cowl] keep each ontology and its domain local, and relate individuals across them by domain relations. Definition 2 can be read as a domain relation from each layer to the base, labelled with a published property and uniform over a model. We have no bridge rules between classes. Contextualized Knowledge Repositories reason within and across contexts, with justified exceptions [@ckr], and are where a fuller treatment should start. Ribière and Dieng-Kuntz let several experts keep distinct viewpoints within one ontology [@ribiere]; our layers are viewpoints on records.

**Ontological analysis.** OntoClean's criteria of identity [@ontoclean] are the natural guide to choosing an entry of the relation map. Where a layer describes a role that the base's thing plays, as with an ingredient, identity is usually right; where the criteria differ, as with a dish and its recipe, it is not. Arapinis and Vieu argue that ontologies should admit complex categories for things that language treats as having several aspects [@arapinis]. We leave the members of a bundle distinct, and do not posit a further entity that they compose.

**Modules, extensions and alignment.** The CIDOC CRM achieves breadth through harmonized extensions of a common core [@doerr], which is layering of the ontology where ours is of the record. Modular reuse asks when one ontology can import another's terms without changing their meaning [@modular]; Proposition 3 is a much weaker guarantee, about data only. Work on alignment repair removes mappings with unwanted consequences [@conservativity], and SSSOM records mappings with their provenance [@sssom], a form that a relation map could take.

**Graphs and multiple views.** A layer corresponds to a named graph [@namedgraphs], and the reading of a concordant stack to a merge of such graphs. The additional element is the entry, with a cardinality given by its model, which lets a stack tell a second value from a disagreement. Units between the triple and the graph have been proposed before, for provenance [@molecules] and for signing [@msg]. In cultural heritage, Nixon et al. attach contexts to individual statements [@nixon], and Minster et al. build knowledge graphs with multiple viewpoints [@minster]. We share the aim of keeping views intact, at the coarser grain of a layer and with the switching in front of the reader.

**Layered composition elsewhere.** Ordered, switchable layers are established in other fields. OpenUSD composes three-dimensional scenes from layers in which the strongest opinion on an attribute wins [@usd], and superimposed information places new information over existing sources [@superimposed]. Our prioritized regime is of this kind. The differences lie in the use of published ontologies for the layers' terms, and in a tested condition under which order does not matter.

## 9. Limitations and future work

**The relation map is a proposal.** It was written for this check, and no domain expert has reviewed it or the four alignments. One of its properties is a placeholder. The map also says nothing about two layers that describe the same thing as each other but not as the base, or about records of different models that concern one thing.

**The test is partial.** It covers named classes, domains, ranges and declared disjointness. It does not check that a property other than `owl:sameAs` suits the classes it relates, and no full reasoner has been run. The absence of a refutation is not evidence of identity.

**Concordance was arranged.** One modeller wrote the example's layers to fit together. Independent sources will disagree, and the choice is then to forbid overlap or to order and audit it, as section 7 illustrates. We have not studied how readers should be shown a disagreement between authorities.

**The prioritized regime is less settled.** Replacing a whole entry suits a correction better than a partial amendment, and other readers of layered data may apply other rules. Layers intended for more than one reader should be concordant, or composed before publication.

**Scale and scope.** The corpus is small, some of its vocabularies are local and under placeholder namespaces, and the book composes everything in the browser. A larger collection would compose on a server.

The immediate next step is to add the relation map to Alizarin's layered graphs, with the test as an extension, so that a publisher can declare a map and a reader can be told which layers claim to describe the same thing. We then intend to apply it where layers have independent authorities: in urban resilience, joining an owner's record of an asset to external evidence about its materials and hazards, and in cultural heritage, where interpretations of a record differ in authority and may differ in what they take the record to be about.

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
- @raad: J. Raad, N. Pernelle, F. Saïs, W. Beek and F. van Harmelen. The sameAs problem: a survey on identity management in the Web of Data. arXiv:1907.10528, 2019.
- @beek: W. Beek, S. Schlobach and F. van Harmelen. A contextualised semantics for owl:sameAs. *ESWC 2016*, LNCS 9678, 405–419.
- @lenses: C. Batchelor et al. Scientific lenses to support multiple views over linked chemistry data. *ISWC 2014*, LNCS 8796, 98–113.
- @lenticular: A. K. Idrissou, R. Hoekstra, F. van Harmelen, A. Khalili and P. van den Besselaar. Is my:sameAs the same as your:sameAs? Lenticular Lenses for context-specific identity. *K-CAP 2017*, 1–8.
- @copredication: D. Liebesman and O. Magidor. Copredication and property inheritance. *Philosophical Issues* 27(1), 2017, 131–166.
- @arapinis: A. Arapinis and L. Vieu. A plea for complex categories in ontologies. *Applied Ontology* 10(3–4), 2015, 285–296.
:::
