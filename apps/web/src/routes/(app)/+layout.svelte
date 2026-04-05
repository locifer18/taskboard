<script lang="ts">
  import { goto } from '$app/navigation';
  import { auth } from '$lib/stores/auth';

  async function handleLogout() {
    auth.logout();
    await goto('/login');
  }
</script>

<header>
  <h1>Task Board</h1>
  <button on:click={handleLogout}>Logout</button>
</header>

<main>
  <slot />
</main>

<style>
  :global(body) {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
    margin: 0;
    padding: 0;
    background-color: #f5f5f5;
  }
  header {
    background-color: #1976d2;
    color: white;
    padding: 16px 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  h1 { margin: 0; }
  button {
    padding: 8px 16px;
    background-color: white;
    color: #1976d2;
    border: none;
    border-radius: 4px;
    cursor: pointer;
  }
  main { padding: 20px; }
</style>
