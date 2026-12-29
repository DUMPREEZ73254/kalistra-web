<script lang="ts">
  import type { Directory } from './directory'
  import { mascots } from '../../backend/mascot'
  import Buddy from './Buddy.svelte'
  export let group:Directory
  export let id:string
  $: pick=group.animal(id)
</script>
{#if pick!==undefined}
  <span class={'avatar mascot tint'+pick} title={mascots[pick]} role="img" aria-label={mascots[pick]}>
    <Buddy {pick}/>
  </span>
{:else}
  <span class="avatar">{group.label(id)[0]?.toUpperCase()}</span>
{/if}

<style>
  .mascot{padding:4px}
</style>
