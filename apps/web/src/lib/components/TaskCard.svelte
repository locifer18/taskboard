<script lang="ts">
  import { selectedTaskId } from '$lib/stores/tasks';
  import type { Task } from '@taskboard/core';
  import { createEventDispatcher } from 'svelte';

  export let task: Task;

  const dispatcher = createEventDispatcher<{ dragstart: Task }>();

  function handleClick() {
    selectedTaskId.set(task.id);
  }

  function handleDragStart(e: DragEvent) {
    dispatcher('dragstart', task);
  }
</script>

<div
  class="card"
  draggable="true"
  on:dragstart={handleDragStart}
  on:click={handleClick}
  role="button"
  tabindex="0"
>
  <h4>{task.title}</h4>
  {#if task.description}
    <p>{task.description}</p>
  {/if}
</div>

<style>
  .card {
    background-color: #f9f9f9;
    border: 1px solid #e0e0e0;
    border-radius: 6px;
    padding: 12px;
    cursor: grab;
    user-select: none;
  }

  .card:hover {
    background-color: #ffffff;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }

  h4 {
    margin: 0 0 8px 0;
    font-size: 0.95rem;
    color: #333;
  }

  p {
    margin: 0;
    font-size: 0.85rem;
    color: #666;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
</style>
