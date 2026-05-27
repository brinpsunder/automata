<script lang="ts">
  import Menu from './lib/components/Menu.svelte';
  import OneD from './lib/modes/OneD.svelte';
  import GameOfLife from './lib/modes/GameOfLife.svelte';
  import ElementSim from './lib/modes/ElementSim.svelte';
  import type { Mode } from './types';

  let mode = $state<Mode | null>(null);

  function back() {
    mode = null;
  }
</script>

{#if mode === '1d'}
  <OneD onBack={back} />
{:else if mode === 'life'}
  <GameOfLife onBack={back} />
{:else if mode === 'elements'}
  <ElementSim onBack={back} />
{:else}
  <Menu onSelect={(m) => (mode = m)} />
{/if}
