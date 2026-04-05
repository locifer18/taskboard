<script lang="ts">
  import { tasks, selectedTaskId } from '$lib/stores/tasks';
  import TaskColumn from './TaskColumn.svelte';
  import TaskDetailModal from './TaskDetailModal.svelte';
  import type { Task } from '@taskboard/core';

  export let tasksData: Task[] = [];

  let isCreatingTask = false;

  $: if (tasksData) {
    tasks.set(tasksData);
  }

  function handleCreateClick() {
    isCreatingTask = true;
  }

  function handleCloseModal() {
    isCreatingTask = false;
    selectedTaskId.set(null);
  }
</script>

<div class="board-container">
  <div class="board-header">
    <h2>Tasks</h2>
    <button on:click={handleCreateClick} class="create-btn">+ Create Task</button>
  </div>

  <div class="board">
    <TaskColumn status="todo" title="To Do" />
    <TaskColumn status="in_progress" title="In Progress" />
    <TaskColumn status="done" title="Done" />
  </div>

  {#if isCreatingTask}
    <TaskDetailModal on:close={handleCloseModal} isNew={true} />
  {:else if $selectedTaskId}
    <TaskDetailModal on:close={handleCloseModal} isNew={false} taskId={$selectedTaskId} />
  {/if}
</div>

<style>
  .board-container {
    max-width: 1400px;
    margin: 0 auto;
  }

  .board-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
  }

  .create-btn {
    padding: 8px 16px;
    background-color: #4caf50;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 1rem;
  }

  .create-btn:hover {
    background-color: #45a049;
  }

  .board {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
    gap: 20px;
  }
</style>
