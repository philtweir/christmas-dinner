// corpus/ -> base models and records, plus one overlay graph and one set of records per layer, for
// the recipe book. Models of their own (new graph ids), on the same upper ontologies as the demo:
// P-Plan, PROV-O, OWL-Time, QUDT, FoodOn, OGS, Wikidata; only the local `ex:`/`kit:` terms are new.
// Every value carries where it came from: every record has one `sources` group (prov:hadPrimarySource), an entry
// per field and source, each linked to the Layer record of the layer that gave it. Each layer holds one Layer
// record of its own (a dcat:Dataset): its name, what it knows, its vocabularies and its place in the stack.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { kindOf, ROOTS } from './vocab.mjs';
import { load, check, resolver, norm } from './corpus.mjs';
const [, , out] = process.argv;
const req = createRequire(import.meta.url);
const napi = req('@alizarin/napi');
req('@alizarin/linked-text-napi/registration.js').register(napi);
req('@alizarin/datetime-napi/registration.js').register(napi);
req('@alizarin/filelist-napi/registration.js').register(napi);

const C = load();
const problems = check(C).bad;
if (problems.length) throw Error(`the corpus doesn't hold to its sources:\n${problems.join('\n')}`);
const cite = resolver(C);

// The vocabularies, as the fetch scripts saved them: not part of any layer.
const read = f => JSON.parse(fs.readFileSync(new URL(`../vocab/${f}.json`, import.meta.url), 'utf8'));
const VOCAB = Object.assign({}, ...['foodon', 'wikidata', 'ogs'].map(f => read(f).classes));
const FDC = read('usda');
for (const [k, v] of Object.entries(FDC.foods)) VOCAB[`fdc:${k}`] = { label: v.description };
for (const [k, v] of Object.entries(FDC.survey)) { VOCAB[`fdc:${k}`] = { label: v.description }; VOCAB[`wweia:${v.category}`] = { label: v.category_label }; }
for (const c of Object.values(VOCAB)) c.label = c.label.replace(/ \((eurofir|efsa foodex2|us cfr|gs1 gpc)\)$/, '');
const CAT = C.ogs.categories.via_foodon;
for (const r of [...CAT.flatMap(([, rs]) => rs), ...Object.values(ROOTS).flat()]) if (!VOCAB[r]) { const l = Object.values(VOCAB).find(v => v.under?.[r])?.under[r]; if (!l) throw Error(`FoodOn has no ${r} above our classes`); VOCAB[r] = { label: l.replace(/ \((eurofir|efsa foodex2|us cfr|gs1 gpc)\)$/, ''), under: {} }; }

// ---- Models ---------------------------------------------------------------------------------------------
const G = { dish: 'd1600000-0000-4000-8000-000000000001', step: 'd1600000-0000-4000-8000-000000000002', equipment: 'd1600000-0000-4000-8000-000000000003', ingredient: 'd1600000-0000-4000-8000-000000000004', layer: 'd1600000-0000-4000-8000-000000000005', page: 'd1600000-0000-4000-8000-000000000006' };
const LAYERS = ['base', 'plan', 'flow', 'time', 'kit', 'food', 'qty', 'ogs', 'recipe', 'original', 'pages'];
const NS = Object.fromEntries(LAYERS.map((k, i) => [k, `bbbbbbbb-0000-4000-8000-${String(i + 1).padStart(12, '0')}`]));
const X = { p: 'http://purl.org/net/p-plan#', prov: 'http://www.w3.org/ns/prov#', time: 'http://www.w3.org/2006/time#', kit: 'https://example.org/kit#', qudt: 'http://qudt.org/schema/qudt/', ex: 'https://example.org/recipe-book#', rdf: 'http://www.w3.org/1999/02/22-rdf-syntax-ns#', rdfs: 'http://www.w3.org/2000/01/rdf-schema#', dcat: 'http://www.w3.org/ns/dcat#', dct: 'http://purl.org/dc/terms/', schema: 'https://schema.org/' };
const S = n => X.schema + n;
const OGS = Object.fromEntries(Object.entries({ course: 'dish.schema.json#/properties/course', components: 'dish.schema.json#/properties/components',
  category: 'ingredient.schema.json#/properties/category', cooking_method: 'dish.schema.json#/$defs/component/properties/cooking_method',
  sweet: 'common.schema.json#/$defs/basic_tastes/properties/sweet', salty: 'common.schema.json#/$defs/basic_tastes/properties/salty',
  fat: 'common.schema.json#/$defs/structural/properties/fat', alcohol_heat: 'common.schema.json#/$defs/structural/properties/alcohol_heat',
  source: 'common.schema.json#/$defs/provenance/properties/source', method: 'common.schema.json#/$defs/provenance/properties/method',
  basic_tastes: 'common.schema.json#/$defs/basic_tastes', ingredient_ref: 'dish.schema.json#/$defs/component/properties/ingredient_ref', preparation_ref: 'dish.schema.json#/$defs/component/properties/preparation_ref', structural: 'common.schema.json#/$defs/structural', provenance: 'common.schema.json#/$defs/provenance' }).map(([k, v]) => [k, `https://opengastronomy.org/schema/v0.6/${v}`]));
const HAS_INGREDIENT = 'http://purl.obolibrary.org/obo/FOODON_00002420';
const plain = x => JSON.parse(JSON.stringify(x));
const cap = s => s[0].toUpperCase() + s.slice(1);
const unwrap = g => (g.graph ? [].concat(g.graph)[0] : g);
const opts = { autocreate_card: true, autocreate_widget: false };
const e = n => X.ex + n;
const add = (parent, alias, datatype, prop, cls, config, cardinality = '1', own = true) => ({ AddNode: {
  parent_alias: parent, alias, name: alias.replaceAll('_', ' '), cardinality, datatype,
  ontology_class: cls, parent_property: prop, options: own ? { is_collector: true } : {}, ...(config ? { config } : {}) } });
const link = (parent, alias, prop, cls, model, own = true) => add(parent, alias, 'resource-instance-list', prop, cls, { graphs: [{ graphid: G[model], name: model }] }, '1', own);
// Structure: a node that groups others, as its ontology does. `sem` starts a nodegroup of its own; `within`
// and `under` sit inside their parent's, so the tiles (and the records the page reads) keep their shape.
const sem = (parent, alias, prop, cls) => add(parent, alias, 'semantic', prop, cls);
const within = (parent, alias, prop, cls) => add(parent, alias, 'semantic', prop, cls, null, '1', false);
const under = (parent, alias, type, prop, cls = e('Value'), config = null) => add(parent, alias, type, prop, cls, config, '1', false);
const group = (root, alias, prop, cls, fields) => [add(root, alias, 'semantic', prop, cls, null, 'n'), ...fields.map(([a, type, p]) => add(alias, a, type, p, e('Value'), null, '1', false))];
// Where each value came from: one group every layer adds to (the same nodes, as the aliases are the same), each
// entry linked to the Layer that gave it.
const sources = root => [add(root, 'sources', 'semantic', X.prov + 'hadPrimarySource', X.prov + 'Entity', null, 'n'),
  ...[['source_field', e('aboutField')], ['source_kind', e('howKnown')], ['source_ref', X.prov + 'hadPrimarySource'], ['source_quote', X.prov + 'value']].map(([a, p]) => add('sources', a, 'string', p, e('Value'), null, '1', false)),
  add('sources', 'source_layer', 'resource-instance-list', X.prov + 'wasAttributedTo', X.dcat + 'Dataset', { graphs: [{ graphid: G.layer, name: 'layer' }] }, '1', false)];
const create = (alias, root, nodes) => unwrap(plain(napi.applyMutationsCreate(JSON.stringify({ options: opts, mutations: [
  { CreateGraph: { name: alias, is_resource: true, root_alias: alias, root_ontology_class: root, graph_id: G[alias] } }, ...nodes] }))));
const overlay = (graph, layer, nodes) => unwrap(plain(napi.applyMutationsFromJson(napi.GraphHandle.fromJsonString(JSON.stringify({ graph: [graph] })), JSON.stringify({ mutations: [...nodes, ...sources(graph.root?.alias ?? graph.nodes.find(n => n.istopnode).alias)], options: opts }))));

// The base is a skeleton: one root node a model, no other nodes, no records. Each layer adds the nodes its
// ontology gives. A node two layers both need (a step's dishes and stage; the instruction the clock and the
// kitchen fill in) gets the same id in each, as Alizarin derives ids from aliases; where both are on, the
// topmost layer's property wins and the classes join.
const base = { dish: create('dish', e('Dish'), []), equipment: create('equipment', e('Place'), []), ingredient: create('ingredient', e('Ingredient'), []), step: create('step', e('Step'), []), layer: create('layer', X.dcat + 'Dataset', []), page: create('page', S('WebPage'), []) };
// A Layer: the same nodes in every layer, so each layer's one Layer record composes like any other.
const layerNodes = [add('layer', 'layer_name', 'string', X.dct + 'title', e('Text')), add('layer', 'layer_knows', 'string', X.dct + 'description', e('Text')),
  add('layer', 'layer_stack', 'number', e('stackOrder'), e('Value')), add('layer', 'layer_tab', 'number', e('tabOrder'), e('Value')),
  add('layer', 'vocabularies', 'semantic', X.dct + 'conformsTo', X.dct + 'Standard', null, 'n'), under('vocabularies', 'vocabulary', 'string', X.rdfs + 'isDefinedBy', e('IRI')),
  // What a layer covers, worked out when the book is built: a tile for each span its Layer record names
  // (`span_of`), whose summary (how many values, the least and the most) and count of records an Aggregate
  // function fills in, folding one node over the layer's own records. See SPANS, below.
  add('layer', 'spans', 'semantic', e('covers'), e('Span'), null, 'n'), under('spans', 'span_of', 'string', X.rdfs + 'label', e('Text')),
  under('spans', 'span_summary', 'non-localized-string', e('summary')), under('spans', 'span_records', 'number', e('recordsFolded'))];
// A note a layer adds, linked to the Layer that added it: the dishes whose ingredients the original never names.
const unlisted = () => [add('dish', 'unlisted', 'semantic', e('unlisted'), e('Note'), null, 'n'), under('unlisted', 'unlisted_note', 'string', X.rdfs + 'comment', e('Text')),
  link('unlisted', 'unlisted_by', X.prov + 'wasAttributedTo', X.dcat + 'Dataset', 'layer', false)];
const picture = (m, prop) => add(m, 'image', 'file-list', prop, S('ImageObject'), { maxFiles: 1, imagesOnly: true, activateMax: true });
const name = (m, prop = e('name'), cls = e('Name')) => add(m, `${m}_name`, 'string', prop, cls);
const dishes = (prop, cls) => link('step', 'dishes', prop, cls, 'dish');
const stage = () => add('step', 'stage', 'string', e('stage'), e('Stage'));
const instruction = (prop, cls) => add('step', 'instruction', 'linked-text', prop, cls, { models: G });
// The original: what was written, in local terms. Names; each step's dishes, its stage of the day and
// the words it comes from (the original's, or the step-by-step doc's), verbatim, with their emphasis.
const original = {
  dish: [name('dish'), add('dish', 'optional', 'boolean', e('onlyIfWanted'), e('Flag'), { trueLabel: { en: 'only if wanted' }, falseLabel: { en: 'always' } })],
  equipment: [name('equipment')],
  ingredient: [name('ingredient')],
  step: [sem('step', 'as_written', e('asWritten'), X.prov + 'Entity'),   // the passage: its lines, and the words they stress
    ...group('as_written', 'original', X.prov + 'hadMember', X.prov + 'Entity', [['original_text', 'string', X.prov + 'value'], ['original_ref', 'string', X.prov + 'hadPrimarySource']]),
    under('as_written', 'emphasis', 'string', e('emphasised'), e('Text')),
    dishes(e('forDish'), e('Dish')), stage(),
    add('step', 'optional', 'boolean', e('onlyIfNeeded'), e('Flag'), { trueLabel: { en: 'only if needed' }, falseLabel: { en: 'always' } })],
};
// The recipe: schema.org's. A dish is a Recipe, a step a HowToStep with its text in our words, part of each
// recipe it serves, with its HowToTools and HowToTips. What schema.org has no term for stays local: the
// stage, the other place, an alternative dish.
const as = (node, cls) => ({ UpdateNode: { node_id: node, ontology_class: cls } });
const recipe = {
  dish: [as('dish', S('Recipe')), name('dish', S('name'), S('Text')),
    add('dish', 'family', 'string', S('recipeCategory'), S('Text')), add('dish', 'note', 'string', S('description'), S('Text')), link('dish', 'alternative_to', e('alternativeTo'), S('Recipe'), 'dish'),
    // How schema.org structures a recipe: its instructions in sections, a stage of the day each, the steps in each; and its ingredients.
    add('dish', 'sections', 'semantic', S('recipeInstructions'), S('HowToSection'), null, 'n'), under('sections', 'section_stage', 'string', S('name'), S('Text')),
    link('sections', 'section_steps', S('itemListElement'), S('HowToStep'), 'step', false),
    link('dish', 'supplies', S('recipeIngredient'), S('HowToSupply'), 'ingredient'),
    // Its picture: an engraving (corpus/images.json), a file list holding one image, as Arches' file-list node takes it.
    picture('dish', S('image'))],
  equipment: [as('equipment', S('HowToTool')), name('equipment', S('name'), S('Text')), add('equipment', 'called', 'string', S('alternateName'), S('Text'))],
  ingredient: [as('ingredient', S('HowToSupply')), name('ingredient', S('name'), S('Text'))],
  step: [as('step', S('HowToStep')), instruction(S('text'), S('Text')), add('instruction', 'instruction_rendered', 'string', e('rendered'), S('Text')),
    dishes(S('isPartOf'), S('Recipe')), stage(),
    link('step', 'equipment', S('tool'), S('HowToTool'), 'equipment'), link('equipment', 'equipment_alt', e('orInstead'), S('HowToTool'), 'equipment', false),
    add('step', 'note', 'string', S('itemListElement'), S('HowToTip'))],
};
// The book's pages beyond the dishes (corpus/pages.json): schema.org's WebPage, with its name, its words (linked text,
// naming the records they refer to), its picture, and the list of records it goes through, which the page loops over.
const pages = { page: [name('page', S('name'), S('Text')), add('page', 'page_text', 'linked-text', S('text'), S('Text'), { models: G }), add('page_text', 'page_rendered', 'string', e('rendered'), S('Text')),
  sem('page', 'page_list', S('mainEntity'), S('ItemList')), under('page_list', 'page_items', 'resource-instance-list', S('itemListElement'), S('Thing'), { graphs: ['step', 'equipment', 'ingredient'].map(m => ({ graphid: G[m], name: m })) }),
  picture('page', S('primaryImageOfPage'))] };
const seconds = { unit: 'second', display: 'friendly:verbose' }, at = { ...seconds, epochDefault: 'serving' };
const models = {
  base,
  original: Object.fromEntries(Object.entries(original).map(([m, nodes]) => [m, overlay(base[m], 'original', nodes)])),
  recipe: Object.fromEntries(Object.entries(recipe).map(([m, nodes]) => [m, overlay(base[m], 'recipe', nodes)])),
  pages: { page: overlay(base.page, 'pages', pages.page) },
  plan: { step: overlay(base.step, 'plan', [as('step', X.p + 'Step'), dishes(X.p + 'isStepOfPlan', X.p + 'Plan'), stage(), link('step', 'preceded_by', X.p + 'isPrecededBy', X.p + 'Step', 'step'), add('step', 'shares', 'string', e('shares'), e('Shared')),
    ...group('step', 'actions', e('hasSubStep'), X.p + 'Step', [['action_no', 'number', e('position')], ['phrase', 'string', e('inTheRecipe')], ['technique', 'string', e('technique')], ['takes', 'string', X.p + 'hasInputVar'], ['makes', 'string', X.p + 'hasOutputVar'], ['meanwhile', 'string', e('alongside')]])]) },
  flow: { dish: overlay(base.dish, 'flow', [name('dish'), link('dish', 'derived_from', X.prov + 'wasDerivedFrom', X.prov + 'Entity', 'dish'),
    // PROV's qualified form of the same: each derivation, from which dish, by which step.
    add('dish', 'derivations', 'semantic', X.prov + 'qualifiedDerivation', X.prov + 'Derivation', null, 'n'),
    link('derivations', 'derivation_entity', X.prov + 'entity', X.prov + 'Entity', 'dish', false), link('derivations', 'derivation_activity', X.prov + 'hadActivity', X.p + 'Step', 'step', false)]) },
  time: { step: overlay(base.step, 'time', [
    instruction(e('instruction'), e('Instruction')),   // what the clock fills in
    add('instruction', 'duration', 'duration', X.time + 'hasDuration', X.time + 'Duration', seconds),
    add('instruction', 'at', 'relative-time', X.time + 'hasBeginning', X.time + 'Instant', at),
    add('instruction', 'at_latest', 'relative-time', e('beginsNoLaterThan'), X.time + 'Instant', at),
    add('instruction', 'repeats', 'duration', e('repeatsEvery'), X.time + 'Duration', seconds),
    add('step', 'soaks', 'string', e('leftFor'), X.time + 'Duration'),
    // How long it cooks: the turkey bag's rule, beside what it took this year.
    sem('step', 'cooking_time', e('cookingTime'), e('CookingTime')),
    within('cooking_time', 'by_the_guide', e('byTheRule'), e('Rule')),
    under('by_the_guide', 'guide_per_lb', 'duration', e('perPound'), X.time + 'Duration', seconds),
    under('by_the_guide', 'guide_over', 'duration', e('plus'), X.time + 'Duration', seconds),
    within('cooking_time', 'this_year', X.time + 'hasTime', X.time + 'ProperInterval'),
    under('this_year', 'took', 'duration', X.time + 'hasDuration', X.time + 'Duration', seconds),
    under('this_year', 'took_for', 'string', e('for'), e('Text')) ]) },
  kit: {
    step: overlay(base.step, 'kit', [instruction(e('instruction'), e('Instruction')), add('instruction', 'setting', 'string', X.kit + 'setting', X.kit + 'Setting'), sem('step', 'placement', X.kit + 'placedIn', X.kit + 'Placement'),
      under('placement', 'vessel', 'string', X.kit + 'vessel', X.kit + 'Vessel'), under('placement', 'compartment', 'string', X.kit + 'compartment', X.kit + 'Compartment'), under('placement', 'holds_until', 'string', X.kit + 'holdsUntil', X.kit + 'Stage')]),
    equipment: overlay(base.equipment, 'kit', [add('equipment', 'equipment_class', 'string', X.rdf + 'type', X.kit + 'Appliance'), add('equipment', 'compartments', 'number', X.kit + 'compartments', X.kit + 'Count'), add('equipment', 'usual_setting', 'string', X.kit + 'setting', X.kit + 'Setting')]) },
  food: {
    step: overlay(base.step, 'food', [link('step', 'uses', HAS_INGREDIENT, 'http://purl.obolibrary.org/obo/FOODON_00002403', 'ingredient')]),
    ingredient: overlay(base.ingredient, 'food', [sem('ingredient', 'food', e('isFood'), e('Food')),   // the food it is: an instance of its FoodOn class
      under('food', 'food_class', 'string', X.rdf + 'type', e('Class')), under('food', 'food_label', 'string', X.rdfs + 'label', e('Text')), under('food', 'food_kind', 'string', e('kind'), e('Text')),
      within('food', 'as_bought', e('asBought'), e('Product')), ...['brand', 'state', 'parts'].map(a => under('as_bought', a, 'string', e(a), e('Text'))),
      within('food', 'matched', e('matchedBy'), X.prov + 'Activity'), under('matched', 'read', 'string', e('ourReading'), e('Text')), under('matched', 'told', 'string', e('toldOn'), e('Text'))]),
    dish: overlay(base.dish, 'food', [add('dish', 'dish_class', 'string', X.rdf + 'type', e('Class')), ...unlisted(),
      sem('dish', 'survey', e('surveyMatch'), e('SurveyMatch')),   // its nearest food in USDA's survey, and that food's category
      under('survey', 'survey_food', 'string', e('surveyFood'), e('Food')), under('survey', 'survey_category', 'string', e('surveyCategory'), e('Class')), under('survey', 'survey_near', 'string', e('howNear'), e('Note'))]) },
  qty: { step: overlay(base.step, 'qty', [add('step', 'amounts', 'semantic', X.qudt + 'hasQuantity', X.qudt + 'Quantity', null, 'n'), under('amounts', 'of_what', 'string', e('ofIngredient')),
    within('amounts', 'quantity', X.qudt + 'quantityValue', X.qudt + 'QuantityValue'), under('quantity', 'value', 'number', X.qudt + 'numericValue'), under('quantity', 'value_to', 'number', e('upTo')), under('quantity', 'unit', 'string', X.qudt + 'hasUnit'), under('quantity', 'about', 'string', e('approximate')),
    within('amounts', 'as_said', e('asWritten'), X.prov + 'Entity'), under('as_said', 'said', 'string', X.prov + 'value'), under('as_said', 'measure', 'string', e('measure')), under('as_said', 'words', 'string', e('inWords'))]) },
  ogs: {
    dish: overlay(base.dish, 'ogs', [add('dish', 'course', 'string', OGS.course, e('Term')), ...unlisted(),
      // OGS's dish: its components, each an ingredient or another dish (a preparation), with its cooking method. OGS also
      // wants each one's role (main protein, sauce...); the recipe never says, so it is left out, not guessed.
      add('dish', 'dish_components', 'semantic', OGS.components, e('Component'), null, 'n'),
      link('dish_components', 'component_ingredient', OGS.ingredient_ref, e('Ingredient'), 'ingredient', false), link('dish_components', 'component_preparation', OGS.preparation_ref, e('Dish'), 'dish', false),
      under('dish_components', 'component_method', 'string', OGS.cooking_method)]),
    step: overlay(base.step, 'ogs', [link('step', 'components', OGS.components, e('Component'), 'ingredient'), ...group('step', 'methods', OGS.cooking_method, e('Method'), [['method_no', 'number', e('position')], ['technique', 'string', e('technique')], ['method', 'string', OGS.cooking_method]])]),
    ingredient: overlay(base.ingredient, 'ogs', [sem('ingredient', 'ogs_category', e('categorised'), e('Categorisation')),   // its OGS category, and how we reached it
      under('ogs_category', 'category', 'string', OGS.category), under('ogs_category', 'category_via', 'string', e('crosswalkVia')), under('ogs_category', 'category_ours', 'string', e('ourCall')),
      sem('ingredient', 'profile', e('tasteProfile'), e('Profile')),   // OGS's profile: basic tastes, structure, and where the figures come from
      within('profile', 'basic_tastes', OGS.basic_tastes, e('BasicTastes')), within('profile', 'structural', OGS.structural, e('Structural')), within('profile', 'provenance', OGS.provenance, X.prov + 'Entity'),
      ...C.ogs.taste.attributes.map(([a]) => under(OGS[a].includes('basic_tastes') ? 'basic_tastes' : 'structural', a, 'number', OGS[a])),
      under('provenance', 'taste_source', 'string', OGS.source), under('provenance', 'taste_method', 'string', OGS.method), under('provenance', 'per_100g', 'string', e('per100g')), under('provenance', 'near', 'string', e('nearestMatch'))]) },
};
for (const l of Object.keys(models).filter(l => l !== 'base')) models[l].layer = overlay(base.layer, l, layerNodes);
const nodegroup = (g, a) => g.nodes.find(n => n.alias === a)?.nodegroup_id;
// The recipe's text is rendered with what the clock and the kitchen fill in: the recipe layer declares it.
models.recipe.step.functions_x_graphs = [{
  id: 'fxg-render', function_id: '60000000-0000-0000-0000-000000000002', graph_id: G.step,
  config: { provider: 'linked-text', mode: 'on_render', member_of: 'recipe', nodegroup: nodegroup(models.recipe.step, 'instruction_rendered'),
    sources: [nodegroup(models.recipe.step, 'instruction'), nodegroup(models.time.step, 'duration'), nodegroup(models.kit.step, 'setting')], nodes: { source: 'instruction', rendered: 'instruction_rendered' } } }];

// A page's words are rendered with their links resolved, as a step's are: the pages layer declares it.
models.pages.page.functions_x_graphs = [{
  id: 'fxg-render-page', function_id: '60000000-0000-0000-0000-000000000002', graph_id: G.page,
  config: { provider: 'linked-text', mode: 'on_render', member_of: 'pages', nodegroup: nodegroup(models.pages.page, 'page_rendered'),
    sources: [nodegroup(models.pages.page, 'page_text')], nodes: { source: 'page_text', rendered: 'page_rendered' } } }];

// ---- Records ----------------------------------------------------------------------------------------------
// Records are written flat, field by field; the graph says where each sits, so they're nested here to match.
function nest(graph, tree) {
  const id = Object.fromEntries(graph.nodes.map(n => [n.nodeid, n])), up = Object.fromEntries(graph.edges.map(e => [id[e.rangenode_id].alias, id[e.domainnode_id].alias]));
  const files = new Set(graph.nodes.filter(n => n.datatype === 'file-list').map(n => n.alias));   // a file list's items are its value, not records
  const go = (o, at) => { const out = {};
    for (const [k, v] of Object.entries(o)) {
      const path = []; for (let p = up[k]; p && p !== at; p = up[p]) path.unshift(p);
      if (k !== '_' && !up[k]) throw Error(`${graph.name}: no node ${k}`);
      let into = out; for (const p of path) into = into[p] = into[p] == null ? {} : typeof into[p] === 'object' && !Array.isArray(into[p]) ? into[p] : { _: into[p] };   // a value with children: its own under _
      const val = files.has(k) ? v : Array.isArray(v) && v.some(x => x && typeof x === 'object' && !x.resourceId) ? v.map(x => go(x, k)) : v && typeof v === 'object' && !Array.isArray(v) && !('_' in v) && k !== 'instruction' ? go(v, k) : v;
      const had = into[k], obj = x => x && typeof x === 'object' && !Array.isArray(x);
      into[k] = !obj(had) ? val : obj(val) ? { ...had, ...val } : { ...had, _: val };   // children already placed: the value goes beside them
    }
    return out; };
  return go(tree, graph.nodes.find(n => n.istopnode).alias);
}
const convert = (graph, layer, key, tree) => {
  napi.registerGraph(JSON.stringify({ graph: [graph] })); tree = nest(graph, tree);
  return plain(napi.treeToTiles(JSON.stringify(tree), graph.graphid, null, key, false, true, false, null, NS[layer])).business_data.resources[0];
};
const D = C.base, used = Object.keys(C.food.ingredients);
const ids = {};
for (const [model, keys, f] of [['dish', [...D.dishes, ...C.flow.juices].map(d => d.key), 'dish_name'], ['equipment', D.equipment.map(q => q.key), 'equipment_name'], ['ingredient', used, 'ingredient_name'], ['step', D.steps.map(s => s.key), 'stage'], ['layer', C.layers.layers.map(l => l.key), 'layer_name'], ['page', Object.keys(C.pages.pages), 'page_name']])
  for (const key of keys) ids[`${model}/${key}`] = convert(models.original[model] ?? models.pages[model], 'base', key, { [f]: key }).resourceinstance.resourceinstanceid;
const to = (model, keys) => keys.map(k => { const id = ids[`${model}/${k}`]; if (!id) throw Error(`no ${model}/${k}`); return { resourceId: id }; });
const clean = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null && v !== '' && !(Array.isArray(v) && !v.length)));
const layers = Object.fromEntries(Object.keys(models).map(k => [k, { graphs: models[k], resources: { dish: [], step: [], equipment: [], ingredient: [], layer: [], page: [] } }]));

// The sources of a record's fields: `@from` if given, else the lines the value was found in.
const LABEL = Object.fromEntries([...C.base.dishes, ...C.base.equipment, ...C.flow.juices].map(d => [d.key, d.label]));
const has = (c, v) => { const q = norm(c.split('|')[1] ?? cite(c).text), n = norm(v); return n && [n, n.replace(/e?s$/, ''), `${n}s`].some(x => x && q.includes(x)); };
const sourcesOf = (rec, fields, lines = rec?.lines ?? []) => fields.flatMap(([f, as = f]) => {
  const vs = [].concat(rec?.[f] ?? []).filter(v => typeof v !== 'object'), hit = lines.filter(c => vs.some(v => has(c, LABEL[v] ?? v) || LABEL[v] && has(c, v)));
  const cs = rec?.['@from']?.[f] ?? rec?.['@from']?.['*'] ?? (hit.length ? hit : lines);
  return cs.map(c => { const r = cite(c); return { field: as, kind: r.kind, ref: r.ref, quote: r.quote ?? r.text }; });
});
const put = (layer, model, key, tree, from = [], name) => {
  tree = clean(tree); if (!Object.keys(tree).length) return;
  tree.sources = [...new Map(from.map(x => [`${x.field}|${x.ref}|${x.quote}`, x])).values()].map(x => clean({ source_field: x.field, source_kind: x.kind, source_ref: x.ref, source_quote: x.quote, source_layer: to('layer', [layer]) }));
  const r = convert(models[layer][model], layer, key, tree);
  if (name) Object.assign(r.resourceinstance, { name, descriptors: { en: { name } } });
  layers[layer].resources[model].push(r);
};
const rule = (field, name) => ({ field, kind: 'computed', ref: `rule:${name}`, quote: cite(`rule:${name}`).text });

// The spans a layer's Layer record names, each the fold of one number node over the layer's own records of a model.
const SPANS = { plan: [{ of: 'actions', model: 'step', path: 'actions.action_no' }], qty: [{ of: 'amounts', model: 'step', path: 'amounts.quantity.value' }] };
// Each layer's Layer record, in that layer.
for (const l of C.layers.layers) put(l.key, 'layer', l.key, { layer_name: l.name, layer_knows: l.knows, layer_stack: l.stack, layer_tab: l.tab, vocabularies: l.vocabularies.map(v => ({ vocabulary: v })), spans: SPANS[l.key]?.map(s => ({ span_of: s.of })) },
  [{ field: 'layer_name', kind: 'ours', ref: 'r-layers', quote: cite('r-layers').text }, ...SPANS[l.key] ? ['span_summary', 'span_records'].map(f => rule(f, 'span')) : []], cap(l.name));

// original: names, and each step's dishes, stage and the words it comes from, verbatim.
for (const d of D.dishes) put('original', 'dish', d.key, { dish_name: d.label, optional: !!d.optional }, sourcesOf(d, [['label', 'dish_name'], ['optional']].filter(([f]) => d[f] != null)), d.label);
for (const q of D.equipment) put('original', 'equipment', q.key, { equipment_name: q.label }, sourcesOf(q, [['label', 'equipment_name']]), q.label);
const inOriginal = i => C.sources.original.filter(p => norm(p.text).includes(norm(i).replace(/e?s$/, ''))).slice(0, 2).map(p => `${p.id}|${p.text}`);
for (const i of used) put('original', 'ingredient', i, { ingredient_name: i }, sourcesOf({ '@from': { name: C.food.ingredients[i]['@from']?.name ?? inOriginal(i) } }, [['name', 'ingredient_name']]), i);
const lines = Object.fromEntries(D.steps.map(s => [s.key, s.lines]));
const words = c => { const r = cite(c); return { original_text: r.quote ?? r.text, original_ref: r.ref }; };
for (const s of D.steps) put('original', 'step', s.key, { original: s.lines.map(words), dishes: to('dish', s.dishes), stage: s.stage, optional: !!s.optional, emphasis: s.emphasis?.join('|') },
  [...sourcesOf({ lines: s.lines }, [['text', 'original']]), ...sourcesOf(s, ['dishes', 'stage', 'optional', 'emphasis'].filter(f => s[f] != null).map(f => [f]))]);

// recipe (schema.org): the recipe as we wrote it out.
for (const q of D.equipment) put('recipe', 'equipment', q.key, { equipment_name: q.label, called: q.called }, sourcesOf(q, [['label', 'equipment_name'], ['called']].filter(([f]) => q[f] != null)), q.label);
for (const i of used) put('recipe', 'ingredient', i, { ingredient_name: i }, sourcesOf({ '@from': { name: C.food.ingredients[i]['@from']?.name ?? inOriginal(i) } }, [['name', 'ingredient_name']]), i);
for (const s of D.steps) put('recipe', 'step', s.key, { instruction: { _: s.text }, dishes: to('dish', s.dishes), stage: s.stage, equipment: to('equipment', [s.equipment]), equipment_alt: s.equipment_alt ? to('equipment', [s.equipment_alt]) : null, note: s.note },
  [...sourcesOf({ lines: [...s.lines, ...(s['@from']?.text ?? [])] }, [['text', 'instruction']]), ...sourcesOf(s, ['dishes', 'stage', 'equipment', 'equipment_alt', 'note'].filter(f => s[f] != null).map(f => [f]))]);

// flow: the juices are records only this layer has.
for (const j of C.flow.juices) put('flow', 'dish', j.key, { dish_name: j.label, derived_from: to('dish', [j.from]), derivations: [{ derivation_entity: to('dish', [j.from]), derivation_activity: to('step', [j.made_by]) }] }, [...sourcesOf(j, [['label', 'dish_name'], ['from', 'derived_from']]), rule('derivations', 'derivation')], j.label);

// food
const F = C.food.ingredients;
for (const i of used) { const x = F[i], kind = kindOf(VOCAB, x.food_class), told = (x['@from']?.food_class ?? []).includes('t-food') ? C.sources.told.find(t => t.id === 't-food').on : null;
  if (kind && x.kind && kind !== x.kind) throw Error(`FoodOn puts ${i} under ${kind}, not ${x.kind}`);
  put('food', 'ingredient', i, { food_class: x.food_class, food_label: x.food_label, food_kind: kind ? null : x.kind, read: x.read, told, brand: x.brand, state: x.state, parts: x.parts },
    sourcesOf(x, ['food_class', 'food_label', 'kind', 'read', 'brand', 'state', 'parts'].filter(f => x[f] != null).map(f => [f, f === 'kind' ? 'food_kind' : f]))); }
for (const [k, d] of Object.entries(C.food.dishes)) put('food', 'dish', k, { dish_class: d.dish_class, unlisted: d.unlisted ? [{ unlisted_note: d.unlisted, unlisted_by: to('layer', ['food']) }] : null, ...(d.survey ? { survey_category: `wweia:${FDC.survey[d.survey].category}`, survey_food: `fdc:${d.survey}`, survey_near: d.survey_near } : {}) },
  sourcesOf(d, [['dish_class'], ['unlisted'], ['survey', 'survey_category'], ['survey', 'survey_food'], ['survey_near']].filter(([f]) => d[f] != null)));
for (const s of D.steps) put('food', 'step', s.key, { uses: to('ingredient', C.food.steps[s.key].uses) }, sourcesOf({ lines: s.lines }, [['uses']]));

// ogs: each ingredient's category through FoodOn's own hierarchy, where the crosswalk reaches it; the taste figures.
const isUnder = (c, r) => c === r || r in (VOCAB[c]?.under ?? {});
const OURS = C.ogs.categories.ours, NONE = C.ogs.categories.none, ogsFrom = C.ogs.categories['@from']['*'].map(c => cite(c));
const per = { sugars: 'g', sodium: 'mg', fat: 'g', alcohol: 'g' };
for (const i of used.filter(i => !NONE.includes(i))) {
  const c = F[i].food_class, hit = !OURS[i] && c && CAT.find(([, rs]) => rs.some(r => isUnder(c, r)));
  if (!OURS[i] && !hit) throw Error(`no OGS category for ${i} (${c})`);
  const cat = OURS[i] ? { category: `ogs-category:${OURS[i].category}`, category_ours: OURS[i].why } : { category: `ogs-category:${hit[0]}`, category_via: hit[1].find(r => isUnder(c, r)) };
  const m = C.ogs.taste.usda[i], f = m && FDC.foods[m.fdc];
  const taste = f ? { ...Object.fromEntries(C.ogs.taste.attributes.map(([a]) => [a, f.rank[a]])), taste_source: `fdc:${m.fdc}`, taste_method: 'computed', near: m.near, per_100g: Object.entries(f.per100g).map(([k, v]) => `${k} ${v} ${per[k]}`).join(', ') } : {};
  put('ogs', 'ingredient', i, { ...cat, ...taste }, [...ogsFrom.map(r => ({ field: 'category', kind: r.kind, ref: r.ref, quote: r.text })), ...(OURS[i] ? [] : [rule('category', 'category')]),
    ...(f ? [rule('sweet', 'taste'), ...C.ogs.taste['@from']['*'].map(c => cite(c)).map(r => ({ field: 'taste_source', kind: r.kind, ref: r.ref, quote: r.text }))] : [])]);
}
const coursesFrom = C.ogs.courses['@from']['*'].map(c => cite(c)).map(r => ({ field: 'course', kind: r.kind, ref: r.ref, quote: r.text }));

// plan, time, kit, qty, ogs methods: by step, in order.
const order = Object.fromEntries(D.stages.map(s => [s.key, s.order]));
const steps = D.steps.map((s, i) => ({ ...s, i })).sort((a, b) => order[a.stage] - order[b.stage] || a.i - b.i);
const maker = Object.fromEntries(C.flow.juices.map(j => [j.key, j.made_by]));
const last = {}, madeBy = {}, anc = {}, METHOD = C.ogs.methods.by_technique;
const ms = d => (d.match(/(\d+)H/)?.[1] ?? 0) * 3600 + (d.match(/(\d+)M/)?.[1] ?? 0) * 60;
for (const s of steps) {
  const P = C.plan.steps[s.key], uses = C.food.steps[s.key].uses, inner = new Set(P.actions.flatMap(a => a.makes ?? [])), own = new Set(uses);
  const before = new Set([...s.dishes.map(d => last[d]), ...(s.uses ?? []).map(u => maker[u]), ...(P.after ?? []), ...P.actions.flatMap(a => a.takes).filter(t => !own.has(t) && !inner.has(t)).map(t => madeBy[t])].filter(Boolean));
  before.delete(s.key);
  for (const p of [...before]) if ([...before].some(o => o !== p && anc[o].has(p))) before.delete(p);
  anc[s.key] = new Set([...before].flatMap(p => [p, ...anc[p]]));
  put('plan', 'step', s.key, { dishes: to('dish', s.dishes), stage: s.stage, actions: P.actions.map((a, i) => clean({ action_no: i + 1, phrase: a.phrase, technique: a.technique, takes: a.takes.join(' + '), makes: a.makes?.join(' + '), meanwhile: a.meanwhile ? 'meanwhile' : null })), preceded_by: to('step', [...before]), shares: P.shares },
    [...sourcesOf(s, [['dishes'], ['stage']]), ...sourcesOf({ '@from': { actions: ['r-actions'] } }, [['actions']]), rule('preceded_by', 'step-order'), ...(P.after ? sourcesOf(P, [['after', 'preceded_by']]) : []), ...(P.shares ? sourcesOf(P, [['shares']], s.lines) : [])]);
  const T = C.time.steps[s.key] ?? {};
  const when = clean({ duration: T.duration, at: T.at, at_latest: T.at_latest, repeats: T.repeats });
  put('time', 'step', s.key, { instruction: Object.keys(when).length ? when : null, soaks: T.soaks, guide_per_lb: T.guide_per_lb, guide_over: T.guide_over, took: T.took, took_for: T.took_for },
    sourcesOf(T, ['duration', 'at', 'at_latest', 'repeats', 'soaks', 'guide_per_lb', 'guide_over', 'took', 'took_for'].filter(f => T[f] != null).map(f => [f]), s.lines));
  const K = C.kit.steps[s.key] ?? {};
  put('kit', 'step', s.key, { instruction: K.setting ? { setting: K.setting } : null, holds_until: K.holds_until, vessel: K.vessel, compartment: K.compartment }, sourcesOf(K, ['setting', 'holds_until', 'vessel', 'compartment'].filter(f => K[f] != null).map(f => [f]), s.lines));
  const A = C.qty.steps[s.key]?.amounts ?? [];
  put('qty', 'step', s.key, { amounts: A.map(a => clean({ of_what: a.of, said: a.said, value: a.value, value_to: a.value_to, unit: a.unit, measure: a.of_unit ?? a.size, about: a.about ? 'about' : null, words: a.words })) },
    A.flatMap(a => [...sourcesOf({ lines: s.lines.filter(l => l.split('|')[1]?.includes(a.said)).map(l => `${l.split('|')[0]}|${a.said}`) }, [['said', `amount of ${a.of}`]]), ...(a['@from'] ? sourcesOf(a, [['value', `amount of ${a.of}`]]) : [])]));
  const comps = uses.filter(i => !NONE.includes(i)), methods = P.actions.map((a, i) => { const m = METHOD[`${s.key}/${a.technique}`] ?? METHOD[a.technique]; return m && { method_no: i + 1, technique: a.technique, method: `ogs-method:${m}` }; }).filter(Boolean);
  put('ogs', 'step', s.key, { components: to('ingredient', comps), methods }, [...sourcesOf({ lines: s.lines }, [['uses', 'components']]).filter(() => comps.length), ...(methods.length ? C.ogs.methods['@from']['*'].map(c => cite(c)).map(r => ({ field: 'methods', kind: r.kind, ref: r.ref, quote: r.text })) : [])]);
  for (const d of s.dishes) last[d] = s.key;
  for (const a of P.actions) for (const x of a.makes ?? []) madeBy[x] = s.key;
}
// The dishes, after their steps: three structures the ontologies give a dish, derived from the steps that serve it.
const stepsOf = d => steps.filter(s => s.dishes.includes(d));   // in the order of the day
// The last cooking method applied to something, or to what is made from it, through a dish's steps in order.
// Where an action makes several things (cooked ham, cooking liquor, cooked carrot and onion), only those named after it carry it on.
const lastMethod = (own, names) => { const has = new Set(names); let last = null;
  for (const s of own) for (const a of C.plan.steps[s.key].actions) if (a.takes.some(x => has.has(x))) {
    const outs = a.makes ?? [], named = outs.filter(o => names.some(n => o.includes(n)));   // a split: only the parts named after it carry it on
    (outs.length > 1 ? named : outs).forEach(m => has.add(m)); const m = METHOD[`${s.key}/${a.technique}`] ?? METHOD[a.technique]; if (m) last = m; }
  return last; };
// A picture, as the file list holds it: one image, its words and its credit (corpus/images.json).
const en = value => ({ en: { value, direction: 'ltr' } });
const fileList = im => im ? [{ name: im.file.split('/').pop(), url: im.file, type: 'image/webp', size: fs.statSync(new URL(`../art/ink/${im.file.split('/').pop()}`, import.meta.url)).size,
  title: en(im.title), alt_text: en(im.alt), attribution: en(creditOf(im)), accepted: true }] : null;
// An engraving's credit: who drew it, and after whom. What it was drawn from is in its sources (a photograph, or the recipe's words).
const creditOf = () => 'Engraved by GPT Image after Mrs Beeton’s Book of Household Management (1861)';
const methodsFrom = C.ogs.methods['@from']['*'].map(c => cite(c)).map(r => ({ field: 'component_method', kind: r.kind, ref: r.ref, quote: r.text }));
for (const d of D.dishes) {
  const own = stepsOf(d.key), made = C.flow.dishes[d.key]?.made_from ?? [], juices = C.flow.juices.filter(j => j.used_by.includes(d.key));
  // schema.org: the recipe's instructions, a section a stage; its ingredients.
  const sections = [...new Set(own.map(s => s.stage))].map(st => ({ section_stage: st, section_steps: to('step', own.filter(s => s.stage === st).map(s => s.key)) }));
  const supplies = [...new Set(own.flatMap(s => C.food.steps[s.key].uses))];
  const im = C.images.dishes[d.key], image = fileList(im);
  put('recipe', 'dish', d.key, { dish_name: d.label, family: d.family, alternative_to: d.alternative_to ? to('dish', [d.alternative_to]) : null, note: d.note, sections, supplies: to('ingredient', supplies), image },
    [...sourcesOf(d, [['label', 'dish_name'], ['family'], ['alternative_to'], ['note']].filter(([f]) => d[f] != null)), ...(im ? sourcesOf(im, [['file', 'image']]) : []), ...(own.length ? [rule('sections', 'sections')] : []), ...(supplies.length ? [rule('supplies', 'supplies')] : [])], d.label);
  // PROV: what it is derived from, and, qualified, by which of its steps.
  const by = y => own.find(s => (s.uses ?? []).includes(y)) ?? own.find(s => s.dishes.includes(y));
  const derivations = [...made, ...juices.map(j => j.key)].map(y => clean({ derivation_entity: to('dish', [y]), derivation_activity: by(y) ? to('step', [by(y).key]) : null }));
  put('flow', 'dish', d.key, { derived_from: to('dish', [...made, ...juices.map(j => j.key)]), derivations },
    [...sourcesOf(C.flow.dishes[d.key], made.length ? [['made_from', 'derived_from']] : []), ...juices.flatMap(j => sourcesOf(j, [['used_by', 'derived_from']])), ...(derivations.length ? [rule('derivations', 'derivation')] : [])]);
  // OGS: its components, each an ingredient or a preparation (another dish), with the method that last cooks it.
  const label = k => [k, LABEL[k]?.toLowerCase()].filter(Boolean);
  const dish_components = [...supplies.filter(i => !NONE.includes(i)).map(i => clean({ component_ingredient: to('ingredient', [i]), component_method: lastMethod(own, [i]) && `ogs-method:${lastMethod(own, [i])}` })),
    ...[...made, ...juices.map(j => j.key)].map(y => clean({ component_preparation: to('dish', [y]), component_method: lastMethod(own, label(y)) && `ogs-method:${lastMethod(own, label(y))}` }))];
  put('ogs', 'dish', d.key, { course: `ogs-course:${C.ogs.courses.by_dish[d.key] ?? C.ogs.courses.by_family[d.family]}`, unlisted: C.food.dishes[d.key]?.unlisted ? [{ unlisted_note: C.food.dishes[d.key].unlisted, unlisted_by: to('layer', ['ogs']) }] : null, dish_components },
    [...coursesFrom, ...(C.food.dishes[d.key]?.unlisted ? [rule('unlisted', 'no-ingredients')] : []), ...(dish_components.length ? [rule('dish_components', 'components'), rule('component_method', 'component-method'), ...methodsFrom] : [])]);
}
// pages: the book's other pages, each going through every record of its kind (the steps in the order of the day).
const EVERY = { step: steps.map(s => s.key), equipment: D.equipment.map(q => q.key), ingredient: used };
for (const [k, p] of Object.entries(C.pages.pages)) { const im = C.images.pages?.[k];
  put('pages', 'page', k, { page_name: p.title, page_text: { _: p.text }, page_items: p.items.flatMap(m => to(m, EVERY[m])), image: fileList(im) },
    [...sourcesOf(p, [['title', 'page_name'], ['text', 'page_text']]), rule('page_items', 'page-items'), ...(im ? sourcesOf(im, [['file', 'image']]) : [])], p.title); }
// kit: the appliances
for (const q of D.equipment) { const k = C.kit.equipment[q.key] ?? {};
  put('kit', 'equipment', q.key, { equipment_class: k.wikidata, compartments: k.compartments, usual_setting: k.usual_setting }, sourcesOf(k, [['wikidata', 'equipment_class'], ['compartments'], ['usual_setting']].filter(([f]) => k[f] != null))); }

// What the page needs beside the layers: the stages and the sources, for the margins and the provenance.
// ---- Spans -------------------------------------------------------------------------------------------------
// Each span's values, by Alizarin's Aggregate function, declared on that layer's Layer graph: run once here, in a
// registry holding only the layer's own records, so the fold is over what that layer gives and nothing else.
const AGGREGATE = '60000000-0000-0000-0000-000000000003', FOLD = '60000000-0000-0000-0000-000000000004';
for (const [l, spans] of Object.entries(SPANS)) {
  const g = models[l].layer, rec = layers[l].resources.layer[0], id = rec.resourceinstance.resourceinstanceid;
  const ng = nodegroup(g, 'spans'), of = g.nodes.find(n => n.alias === 'span_of').nodeid;
  g.functions_x_graphs = [{ id: `fxg-spans-${l}`, function_id: AGGREGATE, graph_id: G.layer, config: { provider: FOLD, config: { items: spans.map(s => ({
    tileid: rec.tiles.find(t => t.nodegroup_id === ng && t.data[of]?.en?.value === s.of).tileid, graph: G[s.model], path: s.path, datatype: 'number',
    into: { span_summary: 'summary', span_records: 'resources' } })) } } }];
  for (const m of new Set([...spans.map(s => s.model), 'layer'])) napi.registerGraph(JSON.stringify({ graph: [models[l][m]] }));
  const registry = new napi.RegistryHandle();
  registry.mergeFromResourcesJson(JSON.stringify([rec, ...new Set(spans.flatMap(s => layers[l].resources[s.model]))]), true, false);
  const wrote = plain(registry.applyAggregateFunctions(id));
  if (wrote.length !== spans.length * 2) throw Error(`${l}: the Aggregate wrote ${JSON.stringify(wrote)}`);
  rec.tiles = plain(registry.getFull(id)).tiles;
}

fs.writeFileSync(out, JSON.stringify({ vocab: VOCAB, layers,
  layer_info: C.layers.layers,   // what the tabs say and the stack order: the same as each layer's Layer record
  stages: D.stages.map(s => ({ key: s.key, label: s.label, order: s.order, day: s.day, said: sourcesOf(s, [['label'], ['day']].filter(([f]) => s[f] != null)) })),
  book: D.dishes.map(d => ids[`dish/${d.key}`]),   // the dishes with a page of their own (not the juices)
  keys: Object.fromEntries(Object.entries(ids).map(([k, v]) => [v, k])),
  sources: C.sources, readings: C.readings.readings }));
console.log(Object.entries(layers).map(([k, l]) => `${k}: ${Object.entries(l.resources).filter(([, r]) => r.length).map(([m, r]) => `${r.length} ${m}`).join(', ')}`).join('\n'));
