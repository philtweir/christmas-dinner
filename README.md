![Christmas Day's successful output evaluation - dinner on the table](docs/article/01-dinner-on-the-table.jpg)

*Christmas Day's successful output evaluation - dinner on the table*

# The True Meaning of Christmas Dinner

**Phil Weir** · Enthusiastic open business advocate, mathematician and developer

***If you enjoy the below, and especially if you don't, please respond in comments. Starter for 10: do we need an online "Industrial Applications of Ontologies Monthly Meetup", to share real-world learnings (success and failure) from healthcare, industrial twins, cultural heritage, to manufacturing, urban twins and resilience? Or is that just more noise?***

Rough glossary: [**Knowledge**](https://en.wikipedia.org/wiki/DIKW_pyramid): data carrying context; [**Knowledge graph**](https://simple.wikipedia.org/wiki/Knowledge_graph): database-like network of entities and rich relationships; [**Ontology**](https://www.oxfordsemantic.tech/faqs/what-is-an-ontology): rules for building knowledge in a certain domain.

---

> ‘What’s the use of their having names,’ the Gnat said, ‘if they won’t answer to them?’ - ‘No use to *them*,’ said Alice; ‘but it’s useful to the people who name them, I suppose. If not, why do things have names at all?’ ~ *Through the Looking Glass, Lewis Carroll*

I love cooking - flavours, tastes, combinations, the smells and heat, anticipation and timing. A form of creativity that encompasses a world of cultures, travel, discovery, history and eating well has a place both in my heart and my stomach.

However, each year I go to the kitchen on Christmas Eve to help Granny Weir, hoping to apprentice on our Great Family Meal, and leave bewildered and overwhelmed (briefly, given the feast that is coming). It's too difficult to explain what needs to be done to share the tasks, and it's a very small kitchen to have a sous-chef who is chopping when stirring is required, peeling potatoes in the space the ham should be resting in, or searching for cloves when the onion already looks like an Schwartz-themed hedgehog, so I am sent back under the police cordon, to return to tea-making duty (as a coffee drinker, this is far from my forte either).

This year, however, I tried another way - if you don't know, don't just ask, **document**. When a gap came up, my mum said "it's so much easier now the preparation is done on Christmas Eve", and I said, "OK, tell me" as I started typing. Below is what happened - it was not so linear, so transcribing would have been hopeless, but with a few tweaks, the below was as typed in a couple of goes.

![Granny Weir's Christmas Dinner](docs/article/02-granny-weirs-christmas-dinner.png)

*Granny Weir's Christmas Dinner*

This has a few inconsistencies - the bread sauce briefly became the white sauce, the celery had been cooked three times on two days, and the ham had enough trips to the slow cooker that it might as well have got a sauna day-pass.

Then I realised - this is a complex but informal industrial process with layers of meaning and implication - timings, flavours, ingredients, preferences, dietary requirements. Our team specialises in pulling apart such head-knowledge and unstructured documents into AI- and human-explorable structures: knowledge graphs. I realised I knew how to learn this, and I could use Flax & Teal open source tooling for AI and knowledge graphs (Alizarin) and Claude to lay this out, and make it as digestible for the head as it is, well, for the belly.

Food for thought.

## Layered Ontologies

![Deconstructed turkey](docs/article/00-deconstructed-turkey.png)

Like a good sherry trifle, meanings contain layers. When I say "turkey", I can mean the bird, the ingredient, the meat in the dish, a combination of nutrients in a balanced diet (perhaps not highest on my Christmas priorities), a part of the intangible cultural heritage of a Belfast Crimbo. I do not mean Turkey-the-country, so clearly this is more precise than just the word: my concept of "a Christmas turkey" has layers or facets in distinct systems or domains of knowledge. If I hadn't been thrown out of the kitchen by the time I started rambling about that, it wouldn't have been long coming.

This is where schemas fall down. Enterprises are often sold on a single-purpose ontology - a use-once formal framework of knowledge, terms and relationships. This limits knowledge to a closed box, an extreme form of [Sapir-Whorf](https://en.wikipedia.org/wiki/Linguistic_relativity), where ideas only exist insofar as they can be expressed in one company's termlist. Arguably, a single-purpose ontology is a fancy, well-documented schema - like an API, you define the RESTful endpoints around entities and the relationships they can share, then everyone in your organization maps to that. That's great, but in contrast, combining internal and external representations of a single entity allows real context - both humans and AI can reason powerfully when you know, say, that the building material this house is made of is X (internal), **and** X has appeared in a sudden upsurge of research papers, or has suddenly dropped in price (external). Let X be pyrite, mica, cladding, ... if AI knows what to look for, in a formal sense, the unknown unknowns can surface themselves early, maybe before a catastrophe. This is why we use ontologies in urban resilience.

My [ELI5](https://en.wiktionary.org/wiki/ELI5) of ontologies is a "shared basis of understanding", where we somehow capture what it is we mean when we use a word or concept that we both can spell. [What](https://www.iso.org/standard/74572.html?googsrc=ai-uk), [a](https://readi-jip.org/wp-content/uploads/2020/10/ISO_15926-14_2020-09-READI-Deliverable.pdf?googsrc=ai-uk) [standard](https://en.wikipedia.org/wiki/ISO_13584?googsrc=ai-uk), [you](https://www.iso.org/standard/57466.html?googsrc=ai-uk) [say](https://github.com/ISO-TC211/ontologies?googsrc=ai-uk)? [Gosh](https://www.iso.org/standard/85100.html?googsrc=ai-uk), [that](https://www.iso.org/standard/72325.html?googsrc=ai-uk) [seems](https://www.iso.org/standard/52887.html?googsrc=ai-uk) [like](https://www.iso.org/standard/84123.html?googsrc=ai-uk) [a](https://www.nist.gov/publications/towards-ontologizing-digital-twin-framework-manufacturing?googsrc=ai-uk) [great](https://www.sciencedirect.com/science/article/pii/S1532046416000290?googsrc=ai-uk) [idea](https://spec.edmcouncil.org/fibo/?googsrc=ai-uk), [maybe](https://unifiedcyberontology.org/?googsrc=ai-uk) [someone](https://obofoundry.org/?googsrc=ai-uk) [should](https://www.w3.org/TR/prov-o/?googsrc=ai-uk) [consider](https://www.w3.org/TR/vocab-ssn/?googsrc=ai-uk) [defining](https://ref.gs1.org/standards/epcis/artefacts?googsrc=ai-uk) [shared](https://unifiedcyberontology.org/?googsrc=ai-uk) [ontologies](https://ieeexplore.ieee.org/document/9774339?googsrc=ai-uk). That would be so much better than shared meaning that's not actually shared, right? Try asking Claude what your internal ontology means sans-query, then ask it what a CIDOC E21 Person is without looking - you might not know, but your reasoning engine sure does.

## When You Accidentally Become Important At Work

Strictly, my first contact with ontologies was when [OWL](https://en.wikipedia.org/wiki/Web_Ontology_Language) appeared in the [BLUG Mascot Hunt](https://github.com/flaxandteal/blug-zoo-list) at Belfast Zoo a decade ago. It was not until a few years later, in 2018, that [Flax & Teal](https://flaxandteal.co.uk/) started working with ontologies in anger through [Arches](https://archesproject.org/) and polar journeys. At the time, ontologies were still for the (Dublin) hardcore. That's a pun for the type of people who know Dublin Core was the origin story of modern web semantics, and that _that_ Dublin is in Ohio, not Ireland.

The arrival of AI was a bizarre twist, as it took well-established, perhaps niche subfields of information and archival science, and put them centre-stage quite suddenly - and semanticists must feel this much more strongly than I do. As an engineering, software and numerics company, we are in an extremely fortunate position to span these worlds - still, domains merged in unexpected ways, and I find it exciting to explore the breadth of that explosion of relevance.

But no-one is reading this because they want to hear about ontologies - we work with great people who have case studies, cutting-edge research and learning materials: [Takin Solutions](https://www.takinsolutions.com/), [UK Digital Twin Centre](https://www.digicatapult.org.uk/programmes/programme/uk-digital-twin-centre/), and the [Getty Conservation Institute](https://www.getty.edu/conservation-institute/), to name a few. You're here because you want to see how I have managed to contort Christmas Dinner into a knowledge graph. Without further ado:

![Recipe Book front page](docs/article/03-recipe-book-front-page.png)

*Recipe Book front page*

Full disclosure: this heavily uses our open source alizarin libraries (Rust bound to Python and JS). **They are to knowledge graph DBs (like Arches), what pandas/numpy are to spreadsheets**. Alizarin has a good range of base/extension value types, from geospatial to fuzzy time to images to wiki-like text blocks. Alizarin is schema-compatible with Arches.

You can see tabs on the left, and matching symbols at the bottom. These are the ontology layers. For example, "what a menu knows" maps to the [OGS](https://opengastronomy.org/) ontology - it takes a gastronomic perspective on each piece of knowledge that's added. "What the clock knows" is OWL-Time, a simple framework for logging timelines.

![Breaking out the sprouts and chestnuts](docs/article/04-sprouts-and-chestnuts.png)

*Breaking out the sprouts and chestnuts*

A systematic representation like this lets Claude restructure the freeform document you saw into a tangible, malleable map of the whole process. It can link, and mash it up effectively, relying on strongly-typed values of durations, relative-time, temperatures, etc. and typed relationships between entities like Hobs, Turkeys and Recipe Steps. In turn this allows it to blend it into more formats, restructure it into learning materials, and more reliably spot factual gaps (for a trace of that, the write-up omitted how sprouts were cooked, leaving the agent to guess - when I later affirmed the record, it dutifully annotated that "Phil said, on 2026-12-26").

Here is the link to the Recipe Book: [https://philtweir.github.io/christmas-dinner/](https://philtweir.github.io/christmas-dinner/) - it is intentionally left as work-in-progress so that you can see how informal, unstructured input turns into uncertainty markers or unspecified quantities.

***Now, if you wish to stop there, that's it - Christmas Dinner explained by our rich knowledge management pipeline and, moreover, my mum. Please leave a comment - is this representative of what you see in processes and systems you need to document? Or have I cherry-picked the sherry trifle?***

***If you must know what happened next, read on...***

---

## What Makes Up the Sausage

![Ontology Layers in Action for Pigs in Blankets](docs/article/05-pigs-in-blankets-layers.png)

*Ontology Layers in Action for Pigs in Blankets*

![Knowledge Values for Melon at the Slicing Step](docs/article/06-melon-slicing-values.png)

*Knowledge Values for Melon at the Slicing Step*

To indulge in a little technical aside, above are the ontology layers. Each entity has presence (knowledge from and relationships within) one or more of these layers. Pigs in blankets is a comparatively small example above, but it almost fits in a screenshot. Similarly, melon slicing is fairly simple, but the layout shows how these work -- we can have, potentially overlapping, properties on each piece of equipment, step, ingredient, dish, etc. that are populated from one or more of these layers. They truly have rich context-ful descriptions.

However, this is still a bit theoretical, why is that good?

![Claude showing how it can combine knowledge](docs/article/07-claude-combining-knowledge.png)

*Claude showing how it can combine knowledge*

In the above example, we can answer the question "when is the greatest resource contention?" by recognizing that an airfryer and a regular oven can share in a pinch, but at this T-20min point - uh-oh - both are full with dishes on tight timelines. This is precisely the type of head knowledge that may not surface for an incoming industrial engineer (or Christmas chef) until the clash occurs, and a strict reading *without context* may hide the fact that other contention points are resolvable by sharing between two pieces of equipment, but not this one.

![Process map, with White Sauce highlighted across layers](docs/article/08-process-map-white-sauce.png)

*Process map, with White Sauce highlighted across layers*

We can take this to silly extremes - a multi-layered tube map of Christmas components from ingredient to plate. There is also an easy mapping to a timeline list of steps, and a shopping list of ingredients, as well as dietary requirements and allergens in any dish, based on any ingredient. Of course, a more rigorous, reliable implementation would take careful review of each source, and tie to supermarket products themselves. As far as I can tell, none of the main supermarkets publish SKU lists against standard taxonomies, so they are missing a trick - AI will make this type of knowledge graph tooling the fastest way to buy, and Tesco used to have some of this available in the heyday of data science. For a research starting point in applications of product classification and knowledge graphs, I found [Kümpel & Beetz (2023)](https://ceur-ws.org/Vol-3637/paper52.pdf) interesting.

If you want to hear more of this - *nó má tá suim agat i gcúrsaí Gaeilge* (if you have interest in Irish language matters) - we are working on a technical demo that applies knowledge graphs as an offline dictionary app for learners. Comment if interested, and watch this space.

Anyhow, all of this to say - alongside tea and dish-washing, I set the groundwork to pull this together with Fable 5.2, Opus 5.6 and 5.5 and our Alizarin tooling. And, most importantly, thanks to Granny Weir, who knew all of this before I even started - evidence from Christmas at 2pm confirms the process is already perfected. I am especially grateful that she agreed for me to do this write-up. However, next year, delegation may be a little more informed.

---

[1] Kümpel, M. and Beetz, M. (2023). ProductKG: A Product Knowledge Graph for User Assistance in Daily Activities. In: Ontology Showcase and Demonstrations Track, 9th Joint Ontology Workshops (JOWO 2023), co-located with FOIS 2023. 19-20 July, 2023, Sherbrooke, Quèbec, Canada, 2023.
