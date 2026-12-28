<!-- A link to another page, or to an entry on one; or just its words, when there is nothing to link to. -->
<script>
  let { l } = $props();
</script>
{#if l.href}<a class={l.cls} href={l.href} title={l.title}>{l.text}</a>{:else}{l.text}{/if}
