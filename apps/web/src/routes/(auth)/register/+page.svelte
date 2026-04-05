<script lang="ts">
  import { registerSchema } from '@taskboard/core';
  import { auth } from '$lib/stores/auth';
  import { apiClient } from '$lib/api/client';
  import { registerUser } from '$lib/api/auth';
  import { goto } from '$app/navigation';

  let email = '';
  let password = '';
  let confirmPassword = '';
  let error = '';
  let loading = false;

  async function handleRegister(e: Event) {
    e.preventDefault();
    loading = true;
    error = '';

    if (password !== confirmPassword) {
      error = 'Passwords do not match';
      loading = false;
      return;
    }

    try {
      registerSchema.parse({ email, password });

      const response = await registerUser(email, password);
      apiClient.setToken(response.token);
      auth.login(response);
      await goto('/dashboard');
    } catch (err: unknown) {
      if (err instanceof Error) {
        error = err.message;
      } else {
        error = 'Registration failed';
      }
    } finally {
      loading = false;
    }
  }
</script>

<div class="register-container">
  <h1>Register</h1>
  {#if error}
    <div class="error">{error}</div>
  {/if}
  <form on:submit={handleRegister}>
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
    <input
      type="password"
      placeholder="Confirm Password"
      bind:value={confirmPassword}
      required
      disabled={loading}
    />
    <button type="submit" disabled={loading}>
      {loading ? 'Registering...' : 'Register'}
    </button>
  </form>
  <p>
    Already have an account? <a href="/login">Login here</a>
  </p>
</div>

<style>
  .register-container {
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
