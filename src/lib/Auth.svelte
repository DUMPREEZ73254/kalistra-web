<script lang="ts">
  import { supabase } from './supabase';

  let email = '';
  let password = '';
  let isRegister = false;
  let message = '';
  let loading = false;

  async function handleAuth() {
    message = '';
    loading = true;

    try {
      if (isRegister) {
        const { error } = await supabase.auth.signUp({
          email,
          password
        });

        if (error) throw error;

        message =
          'Registrasi berhasil. Silakan cek email jika verifikasi email diaktifkan.';
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;

        message = 'Login berhasil!';
      }
    } catch (error) {
      message = error instanceof Error ? error.message : 'Terjadi kesalahan.';
    } finally {
      loading = false;
    }
  }
</script>

<div class="auth-container">
  <div class="auth-card">
    <h1>KALISTRA</h1>

    <h2>{isRegister ? 'Buat Akun' : 'Login'}</h2>

    <input
      type="email"
      placeholder="Email"
      bind:value={email}
    />

    <input
      type="password"
      placeholder="Password"
      bind:value={password}
    />

    <button on:click={handleAuth} disabled={loading}>
      {loading
        ? 'Memproses...'
        : isRegister
          ? 'Register'
          : 'Login'}
    </button>

    {#if message}
      <p>{message}</p>
    {/if}

    <button
      class="switch-button"
      on:click={() => {
        isRegister = !isRegister;
        message = '';
      }}
    >
      {isRegister
        ? 'Sudah punya akun? Login'
        : 'Belum punya akun? Register'}
    </button>
  </div>
</div>

<style>
  .auth-container {
    min-height: 100vh;
    display: flex;
    justify-content: center;
    align-items: center;
    background: #f4f7fb;
  }

  .auth-card {
    width: 350px;
    padding: 30px;
    background: white;
    border-radius: 16px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
  }

  h1 {
    text-align: center;
    margin-bottom: 5px;
  }

  h2 {
    text-align: center;
    margin-bottom: 25px;
  }

  input {
    width: 100%;
    box-sizing: border-box;
    padding: 12px;
    margin-bottom: 12px;
    border: 1px solid #ccc;
    border-radius: 8px;
  }

  button {
    width: 100%;
    padding: 12px;
    border: none;
    border-radius: 8px;
    cursor: pointer;
    margin-top: 5px;
  }

  .switch-button {
    background: transparent;
  }

  p {
    text-align: center;
    margin-top: 15px;
  }
</style>