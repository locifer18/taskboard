import { redirect } from '@sveltejs/kit';
import { browser } from '$app/environment';
import type { LayoutLoad } from './$types';

export const ssr = false;

export const load: LayoutLoad = async () => {
  if (browser && !localStorage.getItem('token')) {
    throw redirect(303, '/login');
  }
  return {};
};
