<!-- In the original: the original's own lines the page's steps quote, verbatim, the quoted words marked. -->
<script>
  let { o } = $props();
</script>
{#snippet run(r)}{#if r.em}<em>{r.text}</em>{:else}{r.text}{/if}{/snippet}
<section class="orig"><h2>In the original</h2><p class="legend">The original’s own lines, exactly as written. The marked words are this page’s; the rest belongs to other dishes.</p>
  {#each o.paras as p}<blockquote><cite>{p.cite}</cite>{#each p.runs as r}{#if r.who}<mark>{@render run(r)}</mark>{:else}<span class="rest">{@render run(r)}</span>{/if}{/each}</blockquote>{/each}
  {#if o.doc.length}<p class="legend">And from the step-by-step doc:</p>{#each o.doc as d}<blockquote class="doc"><cite>{d.cite}</cite><mark>{d.text}</mark></blockquote>{/each}{/if}</section>
