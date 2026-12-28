<!-- Links in a sentence: "a, b and c", or each joined by `sep`. -->
<script>
  import Link from './Link.svelte';
  let { ls, sep = null } = $props();
</script>
{#each ls as l, i}{#if i}{sep ?? (i === ls.length - 1 ? ' and ' : ', ')}{/if}<Link {l} />{/each}
