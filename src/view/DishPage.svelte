<!-- A dish's page: its heading (diet, name, headnote, when), what you will need and the ingredients beside the
     method, the notes, the original's own lines. Everything on it comes from `dishPage` (select/dish.mjs). -->
<script>
  import { dishPage } from '../select/dish.mjs';
  import { tabs, colophon } from '../book.mjs';
  import Known from './Known.svelte';
  import Link from './Link.svelte';
  import Links from './Links.svelte';
  import Step from './Step.svelte';
  import Wheel from './Wheel.svelte';
  import Notes from './Notes.svelte';
  import Original from './Original.svelte';
  let { c, k } = $props();
  const p = $derived(dishPage(c, k));
  const heads = $derived([p.headnote && 'note', p.alternative && 'alternative', p.flow.length && 'flow'].filter(Boolean));
</script>
{#snippet value(v)}<Known k={v.known}>{v.text}</Known>{/snippet}
{#snippet ingredient(i)}{#if i.food}<span class="ing" data-l="food"><Known k={i.known}><Link l={i.label} /></Known></span>{#if i.parts}<small class="parts">{@render value(i.parts)}</small>{/if}{:else}<Known k={i.known}><Link l={i.label} /></Known>{/if}{/snippet}
{#snippet flowLine(f)}<Known k={f.known}>{#if f.made}{'Made from the '}<Links ls={f.made} sep={f.and} />.{:else if f.its}{'Its '}<Link l={f.its} />{` ${f.verb} into the `}<Links ls={f.into} />.{:else}{'It goes into the '}<Link l={f.into} />.{/if}</Known>{/snippet}
<div class="book">{@html tabs(c)}<article class="leaf" aria-label={p.name}><a class="turn" href="#book/{k}/over" aria-label="Turn the page over: the records behind it" title="Turn over: the records behind this page"><span class="hint" aria-hidden="true">Turn over for the records</span></a>
  <header class="rhead"><span>{#if p.family}<span data-l="recipe">{@render value(p.family)}</span>{/if}</span><a href="#book">Contents</a><span>{#if p.course}<span data-l="ogs">{@render value(p.course)}</span>{/if}</span></header>
  {#if p.engraving}<figure class="plate" data-l="recipe"><img src={p.engraving.src} alt={p.engraving.alt} width="1500" height="500" decoding="async"></figure>{/if}
  <div class="btop"><div class="diet">{#each p.diet as d}<span data-l="ogs"><span>{@render value(d)}</span></span>{/each}</div><h1 class="title">{@render value(p.title)}</h1>
    {#if heads.length}<p class="head">{#each heads as h, i}{#if i}{' '}{/if}{#if h === 'note'}<span data-l="recipe">{@render value(p.headnote)}</span>{:else if h === 'alternative'}<span data-l="recipe"><Known k={p.alternative.known}>{'An alternative to the '}<Link l={p.alternative.to} />.</Known></span>{:else}<span data-l="flow">{#each p.flow as f, j}{#if j}{' '}{/if}{@render flowLine(f)}{/each}</span>{/if}{/each}</p>{/if}{#if p.when.length}<dl class="when">{#each p.when as w}<div><dt>{w.term}</dt><dd>{#if w.serve}<span data-l="time"><input type="time" class="serving" data-serving value={w.serve} step="300" aria-label="Serving time" title="Set when you serve: every clock time counts back from it"></span>{:else}<Known k={w.stage.known}>{w.stage.text}{w.stage.day ? ' ' : ''}{#if w.stage.day}<span class="day">({w.stage.day})</span>{/if}</Known>{#if w.at}<span data-l="time">{', '}{@render value(w.at)}</span>{/if}{/if}</dd></div>{/each}</dl>{/if}</div>
  <div class="body"><div class="side">{#if p.need.length || p.vessels.length}<section><h2>You will need</h2><p class="need">{#if p.need.length}<span data-l="recipe">{#each p.need as n, i}{#if i}{', '}{/if}<Known k={n.known}>{#if n.or}{'or the '}{/if}<Link l={n.link} /></Known>{/each}</span>{/if}{#if p.need.length && p.vessels.length}{'; '}{/if}{#each p.vessels as v, i}{#if i}{', '}{/if}<span data-l="kit">{@render value(v)}</span>{/each}</p></section>{/if}{#if p.ingredients.length}<section><h2>Ingredients</h2><ul class="ings">{#each p.ingredients as g}{#if g.head}<li class="grp">{#if g.head.plan}<span data-l="plan">{g.head.plan}</span>{:else}{g.head.text}{/if}</li>{/if}{#each g.items as it}<li class="i" data-l={it.qty ? 'qty' : 'food'}><span>{@render ingredient(it.ing)}</span><span class="bamt">{#if it.amount}{@render value(it.amount)}{:else if it.none}<i class="none">not given</i>{/if}</span></li>{/each}{/each}</ul></section>{/if}{#if p.wheel}<Wheel w={p.wheel} />{/if}</div>
    <div class="method"><h2>Method</h2>{#if !p.stepless}<ol class="steps">{#each p.method as s (s.key)}<Step {s} />{/each}</ol>{:else if p.stepless.none}<p>Which steps belong to this dish is in what the original says, what a recipe site knows and what the planner knows; switch one on.</p>{:else}<p>No steps of its own{#if p.stepless.from.length}{': it is put together from the '}<Links ls={p.stepless.from} sep=", " />{/if}.</p>{/if}</div></div><Notes notes={p.notes} never={p.never} />{#if p.original}<Original o={p.original} />{/if}{@html colophon(c, p.engraving?.credit, p.engraving?.from)}</article></div>
