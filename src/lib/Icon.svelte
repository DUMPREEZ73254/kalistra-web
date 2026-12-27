<script lang="ts">
  import type { IconNode } from 'lucide'
  export let icon: IconNode
  export let size = 20
  export let weight = 1.9
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width={weight} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
  {#each icon as [tag, attrs]}<svelte:element this={tag} {...attrs} />{/each}
</svg>
