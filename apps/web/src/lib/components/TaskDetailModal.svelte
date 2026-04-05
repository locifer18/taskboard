<script lang="ts">
  import { createEventDispatcher, onMount } from 'svelte';
  import { tasks as taskStore, selectedTaskId } from '$lib/stores/tasks';
  import { createTask, updateTask, deleteTask } from '$lib/api/tasks';
  import { generateId } from '@taskboard/core';

  const dispatch = createEventDispatcher();

  export let isNew: boolean = false;
  export let taskId: string | null = null;

  let title = '';
  let description = '';
  let error = '';
  let loading = false;

  onMount(() => {
    if (!isNew && taskId) {
      const existing = $taskStore.find(t => t.id === taskId);
      if (existing) {
        title = existing.title;
        description = existing.description || '';
      }
    }
  });

  async function handleSave(e: Event) {
    e.preventDefault();
    loading = true;
    error = '';
    try {
      if (isNew) {
        const newTask = await createTask({ id: generateId(), title, description: description || null, assigneeId: null });
        taskStore.add(newTask);
      } else if (taskId) {
        const updated = await updateTask(taskId, { title: title || undefined, description: description || null });
        taskStore.update(taskId, updated);
      }
      handleClose();
    } catch (err: unknown) {
      error = err instanceof Error ? err.message : 'Save failed';
    } finally {
      loading = false;
    }
  }

  async function handleDelete() {
    if (!taskId || !confirm('Delete this task?')) return;
    loading = true;
    try {
      await deleteTask(taskId);
      taskStore.remove(taskId);
      handleClose();
    } catch (err: unknown) {
      error = err instanceof Error ? err.message : 'Delete failed';
    } finally {
      loading = false;
    }
  }

  function handleClose() {
    selectedTaskId.set(null);
    dispatch('close');
  }
</script>

<div class="modal-overlay" on:click={handleClose} role="presentation">
  <div class="modal" on:click|stopPropagation>
    <div class="modal-header">
      <h2>{isNew ? 'Create Task' : 'Edit Task'}</h2>
      <button on:click={handleClose} class="close-btn">×</button>
    </div>

    {#if error}
      <div class="error">{error}</div>
    {/if}

    <form on:submit={handleSave}>
      <div class="form-group">
        <label for="title">Title</label>
        <input id="title" type="text" bind:value={title} required disabled={loading} />
      </div>
      <div class="form-group">
        <label for="description">Description</label>
        <textarea id="description" bind:value={description} disabled={loading} rows="4"></textarea>
      </div>
      <div class="form-actions">
        <button type="submit" disabled={loading}>{loading ? 'Saving...' : 'Save'}</button>
        {#if !isNew}
          <button type="button" on:click={handleDelete} disabled={loading} class="delete-btn">Delete</button>
        {/if}
        <button type="button" on:click={handleClose} disabled={loading}>Cancel</button>
      </div>
    </form>
  </div>
</div>

<style>
  .modal-overlay {
    position: fixed; top: 0; left: 0; right: 0; bottom: 0;
    background-color: rgba(0,0,0,0.5);
    display: flex; justify-content: center; align-items: center;
    z-index: 1000;
  }
  .modal {
    background: white; border-radius: 8px;
    box-shadow: 0 4px 16px rgba(0,0,0,0.2);
    width: 90%; max-width: 500px; max-height: 80vh; overflow-y: auto;
  }
  .modal-header {
    display: flex; justify-content: space-between; align-items: center;
    padding: 20px; border-bottom: 1px solid #e0e0e0;
  }
  h2 { margin: 0; }
  .close-btn { background: none; border: none; font-size: 1.5rem; cursor: pointer; color: #666; }
  .error { color: #d32f2f; padding: 10px 20px; }
  form { padding: 20px; }
  .form-group { margin-bottom: 16px; }
  label { display: block; margin-bottom: 4px; font-weight: 500; }
  input, textarea {
    width: 100%; padding: 8px; border: 1px solid #ddd;
    border-radius: 4px; font-size: 1rem; font-family: inherit; box-sizing: border-box;
  }
  .form-actions { display: flex; gap: 10px; margin-top: 20px; }
  button { flex: 1; padding: 10px; border: none; border-radius: 4px; cursor: pointer; font-size: 1rem; }
  button[type='submit'] { background-color: #1976d2; color: white; }
  .delete-btn { background-color: #d32f2f; color: white; }
  button:last-child { background-color: #e0e0e0; }
  button:disabled { background-color: #ccc; cursor: not-allowed; }
</style>
