<script lang="ts">
  import { onMount } from 'svelte';
  import { auth } from '$lib/stores/auth';

  export let data: Record<string, unknown> = {};

  onMount(() => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const [, payload] = token.split('.');
        const claims = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
        auth.set({ token, user: { id: claims.userId, email: claims.email, tenantId: claims.tenantId } });
      } catch {
        localStorage.removeItem('token');
      }
    }
  });
</script>

<slot />
