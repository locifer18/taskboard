<script lang="ts">
  import { auth } from '$lib/stores/auth';
  import { apiClient } from '$lib/api/client';
  import { loginUser } from '$lib/api/auth';
  import { goto } from '$app/navigation';

  let email = '';
  let password = '';
  let error = '';
  let loading = false;

  async function handleLogin(e: Event) {
    e.preventDefault();
    loading = true;
    error = '';

    try {
      const response = await loginUser(email, password);
      apiClient.setToken(response.token);
      auth.login(response);
      await goto('/dashboard');
    } catch (err: unknown) {
      if (err instanceof Error) {
        error = err.message;
      } else {
        error = 'Login failed';
      }
    } finally {
      loading = false;
    }
  }
</script>

<div class="login-container">
  <h1>Login</h1>
  {#if error}
    <div class="error">{error}</div>
  {/if}
  <form on:submit={handleLogin}>
    <input
      type="email"
      placeholder="Email"
      bind:value={email}
      required
      disabled={loading}
    />
    <input
      type="password"
      placeholder="Password"
      bind:value={password}
      required
      disabled={loading}
    />
    <button type="submit" disabled={loading}>
      {loading ? 'Logging in...' : 'Login'}
    </button>
  </form>
  <p>
    Don't have an account? <a href="/register">Register here</a>
  </p>
</div>

<style>
  .login-container {
    max-width: 400px;
    margin: 50px auto;
    padding: 20px;
    border: 1px solid #ccc;
    border-radius: 8px;
  }

  .error {
    color: #d32f2f;
    margin-bottom: 10px;
  }

  form {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  input,
  button {
    padding: 10px;
    border: 1px solid #ddd;
    border-radius: 4px;
    font-size: 1rem;
  }

  button {
    background-color: #1976d2;
    color: white;
    cursor: pointer;
  }

  button:disabled {
    background-color: #ccc;
    cursor: not-allowed;
  }

  a {
    color: #1976d2;
  }
</style>
