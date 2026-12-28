<!-- One step of the method: the layers' furniture in the margin (when, where, with what), its number, its
     text, a remark, the timing guide, and what it waits for. -->
<script>
  import Known from './Known.svelte';
  import Link from './Link.svelte';
  import Links from './Links.svelte';
  import StepText from './StepText.svelte';
  let { s } = $props();
  const m = $derived(s.margin);
</script>
{#snippet value(v)}<Known k={v.known}>{v.text}</Known>{/snippet}
<li class="bstep" class:unnumbered={!s.number} id="step-{s.key}"><div class="margin"><span><span class="stage"><Known k={m.stage.known}><Link l={m.stage.link} /></Known></span></span>{#if m.optional}<span>{@render value(m.optional)}</span>{/if}{#if m.equipment || m.setting}<span>{#if m.equipment}<span data-l="recipe"><Known k={m.equipment.known}><Link l={m.equipment.link} /></Known>{#if m.equipment.alt}<Known k={m.equipment.alt.known}>{' or '}<Link l={m.equipment.alt.link} /></Known>{/if}</span>{/if}{#if m.equipment && m.setting}{', '}{/if}{#if m.setting}<span data-l="kit">{@render value(m.setting)}</span>{/if}</span>{/if}{#if m.vessel}<span><span data-l="kit">{@render value(m.vessel)}</span></span>{/if}{#if m.at}<span><span data-l="time">{@render value(m.at)}</span></span>{/if}{#if m.duration}<span><span data-l="time">{@render value(m.duration)}</span></span>{/if}{#if m.soaks}<span><span data-l="time">{@render value(m.soaks)}</span></span>{/if}{#if m.holds}<span><span data-l="kit">{@render value(m.holds)}</span></span>{/if}{#if m.with}<span>{m.with}</span>{/if}</div>{#if s.number}<span class="no" data-l="plan">{@render value(s.number)}</span>{/if}
  <p class="txt">{#if s.text.mode === 'rendered'}<span data-l="recipe"><Known k={s.text.known}><StepText pieces={s.text.pieces} /></Known></span>{:else if s.text.mode === 'actions'}<span class="acts" data-l="plan"><StepText pieces={s.text.pieces} /></span>{:else}<StepText pieces={s.text.pieces} />{/if}{#if s.remark}<span data-l="recipe"><sup class="r page">{s.remark.n}</sup></span>{/if}{#if s.guide}<span data-l="time"><span class="guide">{@render value(s.guide.bag)}{' '}{#if s.guide.took}{@render value(s.guide.took)}{/if}{#if s.guide.by}{@render value(s.guide.by)}{/if}.</span></span>{/if}{#if s.after.length}<span data-l="plan"><span class="after">{'After '}<Links ls={s.after} />.</span></span>{/if}</p></li>
