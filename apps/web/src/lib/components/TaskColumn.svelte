<script lang="ts">
  import { tasks as taskStore } from '$lib/stores/tasks';
  import TaskCard from './TaskCard.svelte';
  import type { Task, TaskStatus } from '@taskboard/core';

  export let status: TaskStatus;
  export let title: string;

  let draggedTask: Task | null = null;

  $: columnTasks = $taskStore.filter(task => task.status === status);

  function handleDragOver(e: DragEvent) {
    e.preventDefault();
    e.dataTransfer!.dropEffect = 'move';
  }

  async function handleDrop(e: DragEvent) {
    e.preventDefault();
    if (!draggedTask) return;

    taskStore.update(draggedTask.id, { status });

    try {
      const baseUrl = import.meta.env.PUBLIC_API_BASE_URL || 'http://localhost:3000';
      const response = await fetch(`${baseUrl}/api/tasks/${draggedTask.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ status }),
      });

      if (!response.ok) {
        taskStore.update(draggedTask.id, { status: draggedTask.status });
      }
    } catch (err) {
      taskStore.update(draggedTask.id, { status: draggedTask.status });
    }

    draggedTask = null;
  }

  function handleCardDragStart(e: CustomEvent<Task>) {
    draggedTask = e.detail;
  }
</script>

<div
  class="column"
  on:dragover={handleDragOver}
  on:drop={handleDrop}
  role="region"
  aria-label={title}
>
  <h3>{title}</h3>
  <div class="tasks">
    {#each columnTasks as task (task.id)}
      <TaskCard {task} on:dragstart={handleCardDragStart} />
    {/each}
  </div>
</div>

<style>
  .column {
    background-color: white;
    border-radius: 8px;
    padding: 16px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    min-height: 500px;
  }

  h3 {
    margin: 0 0 16px 0;
    color: #333;
  }

  .tasks {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
</style>
