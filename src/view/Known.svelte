<!-- A value, with where it came from: underlined by its strongest source, every source on hover, and the
     numbers of its notes. A value with nothing recorded for it is drawn as it is. -->
<script>
  let { k, children } = $props();
</script>
{#if k}<span class="pv k-{k.kind}" class:open={k.open} title={k.title} tabindex="0">{@render children()}</span>{#each k.sups as s, i}{#if i}<sup class="r">,</sup>{/if}<sup class="r {s.kind}">{s.n}</sup>{/each}{:else}{@render children()}{/if}
