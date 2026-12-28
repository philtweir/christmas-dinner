<!-- The notes at the foot of a page: the numbered notes its values carry, by kind, and what was never recorded. -->
<script>
  import Known from './Known.svelte';
  import { NOTE_KINDS, NOTES_LEGEND } from '../select/known.mjs';
  let { notes, never = [] } = $props();
  const numbered = $derived(notes.map((n, i) => ({ ...n, i: i + 1 })));
  const kinds = $derived(NOTE_KINDS.filter(([k]) => notes.some(n => n.kind === k)));
</script>
{#snippet say(s)}{#if s.told != null}{s.told} <i>({s.by}, {s.on})</i>{:else if s.reading != null}{s.reading} <i>({s.ref})</i>{:else if s.quote != null}“{s.quote}” <i>({s.who})</i>{:else}<Known k={s.known}>{s.text}</Known>{/if}{/snippet}
<section class="notes"><p class="legend"><b>How each thing is known.</b> {NOTES_LEGEND}</p>
  <div class="fn">{#each kinds as [kind, heading]}<div><h3>{heading}</h3><ol>{#each numbered.filter(n => n.kind === kind) as n}<li><span>{n.i}</span><span>{@render say(n.say)}</span></li>{/each}</ol></div>{/each}
  {#if never.length}<div class="never"><h3>Never recorded</h3><ul>{#each [...new Set(never)] as t}<li>{t}</li>{/each}</ul></div>{/if}</div></section>
