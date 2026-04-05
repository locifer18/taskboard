import type { PageLoad } from './$types';
import { listTasks } from '$lib/api/tasks';

export const ssr = false;

export const load: PageLoad = async () => {
  const response = await listTasks();
  return {
    tasks: response.items,
  };
};
