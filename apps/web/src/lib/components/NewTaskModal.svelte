<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { X, Plus, User, Calendar, Tag, AlertCircle } from 'lucide-svelte';
  import type { Task } from '@taskboard/core';

  export let onClose: () => void;

  const dispatch = createEventDispatcher();

  let title = '';
  let description = '';
  let assignee = '';
  let dueDate = '';
  let priority: 'low' | 'medium' | 'high' = 'medium';
  let tags: string[] = [];
  let newTag = '';
  let project = '';
  let error = '';
  let loading = false;

  const priorities = [
    { value: 'low', label: 'Low', color: 'bg-green-100 text-green-800 dark:bg-green-500/10 dark:text-green-300' },
    { value: 'medium', label: 'Medium', color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-500/10 dark:text-yellow-300' },
    { value: 'high', label: 'High', color: 'bg-red-100 text-red-800 dark:bg-red-500/10 dark:text-red-300' }
  ];

  function addTag() {
    if (newTag.trim() && !tags.includes(newTag.trim())) {
      tags = [...tags, newTag.trim()];
      newTag = '';
    }
  }

  function removeTag(tagToRemove: string) {
    tags = tags.filter(tag => tag !== tagToRemove);
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter') {
      event.preventDefault();
      addTag();
    }
  }

  async function handleSubmit(e: Event) {
    e.preventDefault();

    if (!title.trim()) {
      error = 'Title is required';
      return;
    }

    loading = true;
    error = '';

    try {
      const taskData = {
        title: title.trim(),
        description: description.trim() || undefined,
        assignee: assignee.trim() || undefined,
        dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
        priority,
        tags: tags.length > 0 ? tags : undefined,
        project: project.trim() || undefined,
        status: 'on-hold' as const
      };

      dispatch('create', taskData);
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        error = err.message;
      } else {
        error = 'Failed to create task';
      }
    } finally {
      loading = false;
    }
  }
</script>

<div class="fixed inset-0 z-50 flex items-center justify-center">
  <div class="absolute inset-0 bg-black/50 backdrop-blur-sm" on:click={onClose} />

  <div class="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-gray-900 rounded-2xl shadow-2xl">
    <div class="sticky top-0 z-10 border-b px-6 py-4 border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 rounded-t-2xl">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
            <Plus class="w-5 h-5 text-white" />
          </div>
          <h2 class="text-xl font-bold text-gray-900 dark:text-white">Create New Task</h2>
        </div>
        <button on:click={onClose} class="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400 transition-colors">
          <X class="w-5 h-5" />
        </button>
      </div>
    </div>

    <form on:submit={handleSubmit} class="p-6 space-y-6">
      {#if error}
        <div class="p-4 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20">
          <div class="flex items-center gap-2">
            <AlertCircle class="w-5 h-5 text-red-600 dark:text-red-400" />
            <span class="text-red-800 dark:text-red-200 font-medium">{error}</span>
          </div>
        </div>
      {/if}

      <div class="space-y-4">
        <div>
          <label for="title" class="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
            Task Title <span class="text-red-500">*</span>
          </label>
          <input
            id="title"
            type="text"
            bind:value={title}
            placeholder="Enter task title..."
            class="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
            required
            disabled={loading}
          />
        </div>

        <div>
          <label for="description" class="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
            Description
          </label>
          <textarea
            id="description"
            bind:value={description}
            placeholder="Describe the task..."
            rows="4"
            class="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none transition-colors"
            disabled={loading}
          />
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label for="assignee" class="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
              Assignee
            </label>
            <div class="relative">
              <User class="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 dark:text-gray-500" />
              <input
                id="assignee"
                type="text"
                bind:value={assignee}
                placeholder="Assign to..."
                class="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                disabled={loading}
              />
            </div>
          </div>

          <div>
            <label for="dueDate" class="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
              Due Date
            </label>
            <div class="relative">
              <Calendar class="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 dark:text-gray-500" />
              <input
                id="dueDate"
                type="date"
                bind:value={dueDate}
                class="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                disabled={loading}
              />
            </div>
          </div>
        </div>

        <div>
          <label class="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3">
            Priority
          </label>
          <div class="flex gap-3">
            {#each priorities as p}
              <button
                type="button"
                on:click={() => priority = p.value}
                class="px-4 py-2 rounded-lg font-medium text-sm transition-all {priority === p.value ? p.color + ' ring-2 ring-blue-500' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'}"
                disabled={loading}
              >
                {p.label}
              </button>
            {/each}
          </div>
        </div>

        <div>
          <label for="project" class="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
            Project
          </label>
          <input
            id="project"
            type="text"
            bind:value={project}
            placeholder="Project name..."
            class="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
            disabled={loading}
          />
        </div>

        <div>
          <label class="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
            Tags
          </label>
          <div class="flex flex-wrap gap-2 mb-3">
            {#each tags as tag}
              <span class="inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium bg-purple-100 text-purple-800 dark:bg-purple-500/10 dark:text-purple-300">
                {tag}
                <button
                  type="button"
                  on:click={() => removeTag(tag)}
                  class="ml-1 hover:bg-purple-200 dark:hover:bg-purple-500/20 rounded-full p-0.5"
                  disabled={loading}
                >
                  <X class="w-3 h-3" />
                </button>
              </span>
            {/each}
          </div>
          <div class="flex gap-2">
            <div class="relative flex-1">
              <Tag class="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-gray-500" />
              <input
                type="text"
                bind:value={newTag}
                on:keydown={handleKeydown}
                placeholder="Add a tag..."
                class="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm transition-colors"
                disabled={loading}
              />
            </div>
            <button
              type="button"
              on:click={addTag}
              disabled={!newTag.trim() || loading}
              class="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded-lg font-medium text-sm transition-colors"
            >
              Add
            </button>
          </div>
        </div>
      </div>

      <div class="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-800">
        <button
          type="button"
          on:click={onClose}
          disabled={loading}
          class="px-6 py-2.5 rounded-lg font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading || !title.trim()}
          class="px-6 py-2.5 rounded-lg font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 transition-colors flex items-center gap-2"
        >
          {#if loading}
            <div class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          {/if}
          Create Task
        </button>
      </div>
    </form>
  </div>
</div>