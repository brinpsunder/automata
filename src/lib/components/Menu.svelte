<script lang="ts">
  import type { Mode } from '../../types';

  type Props = { onSelect: (m: Mode) => void };
  let { onSelect }: Props = $props();
</script>

<div class="container">
  <div class="page-header">
    <h1>Celični avtomati</h1>
  </div>

  <div class="card">
    <p>
      Vaja sestoji iz dveh delov. Prvi del prikazuje osnove celičnih avtomatov:
      1D elementarni avtomat in 2D igro življenja. Drugi del nadgrajuje 2D avtomat
      v simulacijo elementov (pesek, voda, les, ogenj, dim, balon) z jamo, generirano
      s pravilom <code>B678/S2345678</code>.
    </p>
  </div>

  <div class="menu-grid">
    <button class="menu-item" onclick={() => onSelect('1d')}>
      <h3>1D celični avtomat</h3>
      <p>Wolframova pravila 0–255, prikaz zgodovine po vrsticah.</p>
    </button>
    <button class="menu-item" onclick={() => onSelect('life')}>
      <h3>2D Igra življenja</h3>
      <p>Conwayjevo pravilo B3/S23 na kvadratni mreži.</p>
    </button>
    <button class="menu-item" onclick={() => onSelect('elements')}>
      <h3>Simulacija elementov</h3>
      <p>Jama + pesek, voda, les, ogenj, dim, balon.</p>
    </button>
  </div>
</div>
