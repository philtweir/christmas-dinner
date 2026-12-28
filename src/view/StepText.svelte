<!-- A step's text, from its pieces (select/text.mjs): links, filled values, gaps, quoted lines, emphasis. -->
<script>
  let { pieces } = $props();
</script>
{#snippet words(p)}{#if p.em}{p.text.slice(0, p.em[0])}<em>{p.text.slice(p.em[0], p.em[0] + p.em[1])}</em>{p.text.slice(p.em[0] + p.em[1])}{:else}{p.text}{/if}{/snippet}
{#each pieces as p}{#if p.href}<a class={p.cls} href={p.href} title={p.title}>{@render words(p)}</a>{:else if p.fill}<span class="fill" style="border-color:var(--{p.fill})">{@render words(p)}</span>{:else if p.gap}<button class="gap" data-on={p.gap} style="color:var(--{p.gap})" title={p.title}>{@render words(p)}</button>{:else if p.said}<q class="said" class:doc={p.doc} title={p.doc ? 'From the step-by-step doc' : 'From the original'}>{@render words(p)}</q>{:else}{@render words(p)}{/if}{/each}
