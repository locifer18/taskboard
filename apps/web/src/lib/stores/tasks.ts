// Task store - global state for task list
import { writable } from 'svelte/store';
import type { Task } from '@taskboard/core';

function createTaskStore() {
  const { subscribe, set, update } = writable<Task[]>([]);

  return {
    subscribe,
    set,
    add: (task: Task) => update(t => [...t, task]),
    remove: (id: string) => update(t => t.filter(task => task.id !== id)),
    update: (id: string, changes: Partial<Task>) => 
      update(t => t.map(task => task.id === id ? { ...task, ...changes } : task)),
  };
}

export const tasks = createTaskStore();

export const selectedTaskId = writable<string | null>(null);
