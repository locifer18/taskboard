<script lang="ts">
  import { onMount } from 'svelte';
  import { tasks, selectedTaskId } from '$lib/stores/tasks';
  import { auth } from '$lib/stores/auth';
  import TaskBoard from '$lib/components/TaskBoard.svelte';
  import TaskDetailModal from '$lib/components/TaskDetailModal.svelte';
  import { listTasks } from '$lib/api/tasks';
  import type { Task } from '@taskboard/core';

  export let data: { tasks: Task[] };

  let tasksLoading = true;
  let isCreatingTask = false;

  onMount(async () => {
    try {
      const response = await listTasks();
      tasks.set(response.items || []);
    } catch (e) {
      console.error('Failed to load tasks:', e);
    } finally {
      tasksLoading = false;
    }
  });

  function handleCloseModal() {
    isCreatingTask = false;
    selectedTaskId.set(null);
  }
</script>

{#if tasksLoading}
  <div style="text-align:center; padding: 60px">Loading tasks...</div>
{:else}
  <TaskBoard tasksData={$tasks} />
{/if}

{#if isCreatingTask}
  <TaskDetailModal on:close={handleCloseModal} isNew={true} />
{:else if $selectedTaskId}
  <TaskDetailModal on:close={handleCloseModal} isNew={false} taskId={$selectedTaskId} />
{/if}
