<script lang="ts">
  import { onMount } from 'svelte';
  import { supabase } from './lib/supabase';
  import Auth from './lib/Auth.svelte';

  type Question = {
    id: number;
    first: number;
    second: number;
    answer: number;
    difficulty: string;
    topic: string;
  };

  let session: any = null;
  let checkingSession = true;

  let questions: Question[] = [];
  let loading = false;
  let message = '';
  let errorMessage = '';

  let search = '';
  let difficultyFilter = 'Semua tingkat';

  let showForm = false;
  let editingId: number | null = null;

  let first = '';
  let second = '';
  let answer = '';
  let difficulty = 'Mudah';
  let topic = '';

  const API_URL = 'https://kalistra-api.onrender.com';

  // =========================
  // CEK LOGIN SUPABASE
  // =========================
  onMount(async () => {
    const { data } = await supabase.auth.getSession();

    session = data.session;
    checkingSession = false;

    await loadQuestions();

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      session = newSession;
    });

    return () => {
      subscription.unsubscribe();
    };
  });

  // =========================
  // LOAD DATA SOAL
  // =========================
  async function loadQuestions() {
    try {
      loading = true;
      errorMessage = '';

      const response = await fetch('https://kalistra-api.onrender.com/api/questions');

      if (!response.ok) {
        throw new Error('Gagal mengambil data soal.');
      }

      const data = await response.json();

      questions = Array.isArray(data) ? data : [];
    } catch (error) {
      console.error(error);
      errorMessage = 'Gagal mengambil data soal dari server.';
    } finally {
      loading = false;
    }
  }

  // =========================
  // LOGOUT
  // =========================
  async function logout() {
    await supabase.auth.signOut();

    session = null;
    questions = [];
  }

  // =========================
  // RESET FORM
  // =========================
  function resetForm() {
    first = '';
    second = '';
    answer = '';
    difficulty = 'Mudah';
    topic = '';
    editingId = null;
    showForm = false;
  }

  // =========================
  // TAMBAH / UPDATE SOAL
  // =========================
  async function saveQuestion() {
    message = '';
    errorMessage = '';

    if (!first || !second || !answer || !topic) {
      errorMessage = 'Semua data soal harus diisi.';
      return;
    }

    try {
      const questionData = {
        first: Number(first),
        second: Number(second),
        answer: Number(answer),
        difficulty,
        topic
      };

      let response;

      if (editingId !== null) {
        response = await fetch(
          `https://kalistra-api.onrender.com/api/questions/${editingId}`,
          {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(questionData)
          }
        );
      } else {
        response = await fetch(
          'https://kalistra-api.onrender.com/api/questions',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(questionData)
          }
        );
      }

      if (!response.ok) {
        throw new Error('Gagal menyimpan soal.');
      }

      message =
        editingId !== null
          ? 'Soal berhasil diperbarui.'
          : 'Soal berhasil ditambahkan.';

      resetForm();
      await loadQuestions();
    } catch (error) {
      console.error(error);
      errorMessage = 'Gagal menyimpan soal.';
    }
  }

  // =========================
  // EDIT SOAL
  // =========================
  function editQuestion(question: Question) {
    editingId = question.id;

    first = String(question.first);
    second = String(question.second);
    answer = String(question.answer);
    difficulty = question.difficulty;
    topic = question.topic;

    showForm = true;

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }

  // =========================
  // DELETE SOAL
  // =========================
  async function deleteQuestion(id: number) {
    const yakin = confirm('Yakin ingin menghapus soal ini?');

    if (!yakin) return;

    try {
      const response = await fetch(
        `https://kalistra-api.onrender.com/api/questions/${id}`,
        {
          method: 'DELETE'
        }
      );

      if (!response.ok) {
        throw new Error('Gagal menghapus soal.');
      }

      message = 'Soal berhasil dihapus.';

      await loadQuestions();
    } catch (error) {
      console.error(error);
      errorMessage = 'Gagal menghapus soal.';
    }
  }

  // =========================
  // FILTER SOAL
  // =========================
  $: filteredQuestions = questions.filter((question) => {
    const keyword = search.toLowerCase();

    const cocokSearch =
      question.topic.toLowerCase().includes(keyword) ||
      `${question.first} x ${question.second}`
        .toLowerCase()
        .includes(keyword);

    const cocokDifficulty =
      difficultyFilter === 'Semua tingkat' ||
      question.difficulty === difficultyFilter;

    return cocokSearch && cocokDifficulty;
  });

  // =========================
  // STATISTIK
  // =========================
  $: totalSoal = questions.length;

  $: mudah = questions.filter(
    (q) => q.difficulty === 'Mudah'
  ).length;

  $: sedang = questions.filter(
    (q) => q.difficulty === 'Sedang'
  ).length;

  $: sulit = questions.filter(
    (q) => q.difficulty === 'Sulit'
  ).length;
</script>

{#if checkingSession}

  <!-- LOADING -->
  <div class="loading-screen">
    <div class="loading-box">
      <div class="spinner"></div>
      <h2>KALISTRA</h2>
      <p>Memeriksa sesi login...</p>
    </div>
  </div>

{:else if !session}

  <!-- =========================
       BELUM LOGIN
       HANYA AUTH YANG TAMPIL
       ========================= -->
  <Auth />

{:else}

  <!-- =========================
       SUDAH LOGIN
       DASHBOARD
       ========================= -->

  <div class="app">

    <!-- SIDEBAR -->
    <aside class="sidebar">

      <div class="brand">
        <div class="brand-logo">K</div>

        <div>
          <h2>KALISTRA</h2>
          <span>Learning Dashboard</span>
        </div>
      </div>

      <div class="menu-title">
        MENU UTAMA
      </div>

      <div class="menu-item active">
        <span>▦</span>
        <span>Bank Soal</span>
      </div>

      <div class="menu-item disabled">
        <span>▤</span>
        <span>Hasil Latihan</span>
        <small>Segera</small>
      </div>

      <div class="menu-item disabled">
        <span>♙</span>
        <span>Data Siswa</span>
        <small>Segera</small>
      </div>

      <div class="sidebar-bottom">
        <button class="logout-btn" on:click={logout}>
          ⇥ Keluar
        </button>
      </div>

    </aside>

    <!-- MAIN -->
    <main class="main">

      <!-- HEADER -->
      <header class="header">

        <div class="breadcrumb">
          <span>Dashboard</span>
          <b>/</b>
          <strong>Bank Soal</strong>
        </div>

        <div class="profile">
          <div>
            <strong>Administrator</strong>
            <span>Pengelola KALISTRA</span>
          </div>

          <div class="avatar">
            A
          </div>
        </div>

      </header>

      <!-- CONTENT -->
      <section class="content">

        <div class="page-heading">

          <div>
            <p class="eyebrow">
              PENGELOLAAN PEMBELAJARAN
            </p>

            <h1>Bank Soal Perkalian</h1>

            <p>
              Kelola dan atur soal perkalian untuk latihan siswa.
            </p>
          </div>

          <button
            class="add-button"
            on:click={() => {
              resetForm();
              showForm = true;
            }}
          >
            + Tambah Soal
          </button>

        </div>

        <!-- NOTIFICATION -->
        {#if message}
          <div class="success-message">
            ✓ {message}
          </div>
        {/if}

        {#if errorMessage}
          <div class="error-message">
            ⚠ {errorMessage}
          </div>
        {/if}

        <!-- STATISTICS -->
        <div class="stats">

          <div class="stat-card">
            <div>
              <span>Total Soal</span>
              <strong>{totalSoal}</strong>
              <small>Soal tersimpan</small>
            </div>

            <div class="stat-icon purple">
              ▤
            </div>
          </div>

          <div class="stat-card">
            <div>
              <span>Tingkat Mudah</span>
              <strong>{mudah}</strong>
              <small>Soal dasar</small>
            </div>

            <div class="stat-icon green">
              ✓
            </div>
          </div>

          <div class="stat-card">
            <div>
              <span>Tingkat Sedang</span>
              <strong>{sedang}</strong>
              <small>Soal menengah</small>
            </div>

            <div class="stat-icon orange">
              ◆
            </div>
          </div>

          <div class="stat-card">
            <div>
              <span>Tingkat Sulit</span>
              <strong>{sulit}</strong>
              <small>Soal lanjutan</small>
            </div>

            <div class="stat-icon red">
              ★
            </div>
          </div>

        </div>

        <!-- FORM -->
        {#if showForm}

          <div class="form-card">

            <div class="form-header">
              <div>
                <p class="eyebrow">FORM DATA SOAL</p>

                <h2>
                  {editingId !== null
                    ? 'Edit Soal'
                    : 'Tambah Soal Baru'}
                </h2>
              </div>

              <button
                class="close-button"
                on:click={resetForm}
              >
                ×
              </button>
            </div>

            <div class="form-grid">

              <div class="form-group">
                <label>Angka Pertama</label>

                <input
                  type="number"
                  min="1"
                  bind:value={first}
                  placeholder="Contoh: 7"
                />
              </div>

              <div class="form-group">
                <label>Angka Kedua</label>

                <input
                  type="number"
                  min="1"
                  bind:value={second}
                  placeholder="Contoh: 8"
                />
              </div>

              <div class="form-group">
                <label>Jawaban</label>

                <input
                  type="number"
                  min="0"
                  bind:value={answer}
                  placeholder="Contoh: 56"
                />
              </div>

              <div class="form-group">
                <label>Tingkat Kesulitan</label>

                <select bind:value={difficulty}>
                  <option value="Mudah">Mudah</option>
                  <option value="Sedang">Sedang</option>
                  <option value="Sulit">Sulit</option>
                </select>
              </div>

              <div class="form-group full">
                <label>Topik</label>

                <input
                  type="text"
                  bind:value={topic}
                  placeholder="Contoh: Perkalian dasar"
                />
              </div>

            </div>

            <div class="form-actions">

              <button
                class="cancel-button"
                on:click={resetForm}
              >
                Batal
              </button>

              <button
                class="save-button"
                on:click={saveQuestion}
              >
                {editingId !== null
                  ? 'Simpan Perubahan'
                  : 'Simpan Soal'}
              </button>

            </div>

          </div>

        {/if}

        <!-- TABLE CARD -->
        <div class="table-card">

          <div class="table-header">

            <div>
              <p class="eyebrow">
                DAFTAR SOAL
              </p>

              <h2>Soal Perkalian</h2>

              <p>
                Kelola seluruh soal perkalian yang tersedia.
              </p>
            </div>

            <div class="count">
              {filteredQuestions.length} data
            </div>

          </div>

          <!-- FILTER -->
          <div class="filters">

            <div class="search-box">
              <span>⌕</span>

              <input
                type="text"
                bind:value={search}
                placeholder="Cari soal perkalian..."
              />
            </div>

            <select bind:value={difficultyFilter}>
              <option>Semua tingkat</option>
              <option>Mudah</option>
              <option>Sedang</option>
              <option>Sulit</option>
            </select>

          </div>

          <!-- TABLE -->
          {#if loading}

            <div class="empty">
              <div class="spinner small"></div>
              <p>Memuat data soal...</p>
            </div>

          {:else if filteredQuestions.length === 0}

            <div class="empty">
              <div class="empty-icon">▤</div>

              <h3>
                Belum ada soal
              </h3>

              <p>
                Belum ada data yang sesuai dengan pencarian.
              </p>
            </div>

          {:else}

            <div class="table-wrapper">

              <table>

                <thead>
                  <tr>
                    <th>ID</th>
                    <th>SOAL</th>
                    <th>JAWABAN</th>
                    <th>TINGKAT</th>
                    <th>TOPIK</th>
                    <th>AKSI</th>
                  </tr>
                </thead>

                <tbody>

                  {#each filteredQuestions as question}

                    <tr>

                      <td>
                        #{question.id}
                      </td>

                      <td class="question">
                        {question.first}
                        ×
                        {question.second}
                      </td>

                      <td>
                        {question.answer}
                      </td>

                      <td>

                        <span
                          class:easy={question.difficulty === 'Mudah'}
                          class:medium={question.difficulty === 'Sedang'}
                          class:hard={question.difficulty === 'Sulit'}
                          class="badge"
                        >
                          {question.difficulty}
                        </span>

                      </td>

                      <td>
                        {question.topic}
                      </td>

                      <td>

                        <div class="actions">

                          <button
                            class="edit-btn"
                            on:click={() => editQuestion(question)}
                          >
                            Edit
                          </button>

                          <button
                            class="delete-btn"
                            on:click={() => deleteQuestion(question.id)}
                          >
                            Hapus
                          </button>

                        </div>

                      </td>

                    </tr>

                  {/each}

                </tbody>

              </table>

            </div>

          {/if}

        </div>

      </section>

    </main>

  </div>

{/if}

<style>

  :global(*) {
    box-sizing: border-box;
  }

  :global(body) {
    margin: 0;
    font-family:
      Inter,
      -apple-system,
      BlinkMacSystemFont,
      "Segoe UI",
      sans-serif;

    background: #f4f7fb;
    color: #18253b;
  }

  :global(button),
  :global(input),
  :global(select) {
    font-family: inherit;
  }

  /* =========================
     LOADING
     ========================= */

  .loading-screen {
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #f4f7fb;
  }

  .loading-box {
    text-align: center;
  }

  .loading-box h2 {
    margin: 15px 0 5px;
    letter-spacing: 2px;
  }

  .loading-box p {
    color: #8c98aa;
  }

  .spinner {
    width: 35px;
    height: 35px;
    border: 4px solid #dfe8f0;
    border-top-color: #14b8a6;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
    margin: auto;
  }

  .spinner.small {
    width: 28px;
    height: 28px;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  /* =========================
     APP
     ========================= */

  .app {
    min-height: 100vh;
    display: flex;
  }

  /* =========================
     SIDEBAR
     ========================= */

  .sidebar {
    width: 225px;
    min-height: 100vh;
    background: #17243c;
    color: white;
    padding: 30px 15px;
    position: fixed;
    left: 0;
    top: 0;
    bottom: 0;
    display: flex;
    flex-direction: column;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 0 8px 35px;
  }

  .brand-logo {
    width: 40px;
    height: 40px;
    border-radius: 11px;
    background: #18b8a7;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 800;
    font-size: 21px;
  }

  .brand h2 {
    margin: 0;
    font-size: 16px;
    letter-spacing: 1px;
  }

  .brand span {
    display: block;
    color: #aab7ca;
    font-size: 10px;
    margin-top: 4px;
  }

  .menu-title {
    color: #8392ab;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 1px;
    padding: 0 20px;
    margin-bottom: 15px;
  }

  .menu-item {
    height: 43px;
    border-radius: 10px;
    padding: 0 14px;
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 13px;
    margin-bottom: 8px;
  }

  .menu-item.active {
    background: #29425f;
    border-left: 3px solid #18c1ae;
  }

  .menu-item.disabled {
    color: #d3dbea;
    opacity: 0.75;
  }

  .menu-item small {
    margin-left: auto;
    color: #8190a9;
    font-size: 9px;
  }

  .sidebar-bottom {
    margin-top: auto;
  }

  .logout-btn {
    width: 100%;
    border: 0;
    background: transparent;
    color: #c5cfdd;
    padding: 12px;
    text-align: left;
    cursor: pointer;
    border-radius: 8px;
  }

  .logout-btn:hover {
    background: #263752;
    color: white;
  }

  /* =========================
     MAIN
     ========================= */

  .main {
    margin-left: 225px;
    width: calc(100% - 225px);
    min-height: 100vh;
  }

  .header {
    height: 80px;
    background: white;
    border-bottom: 1px solid #e7edf3;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 38px;
  }

  .breadcrumb {
    display: flex;
    gap: 13px;
    align-items: center;
    font-size: 12px;
  }

  .breadcrumb span {
    color: #8d9aac;
  }

  .breadcrumb b {
    color: #c3cbd5;
  }

  .profile {
    display: flex;
    align-items: center;
    gap: 13px;
  }

  .profile div:first-child {
    text-align: right;
  }

  .profile strong {
    display: block;
    font-size: 12px;
  }

  .profile span {
    display: block;
    font-size: 10px;
    color: #9aa6b7;
    margin-top: 4px;
  }

  .avatar {
    width: 34px;
    height: 34px;
    background: #e3f7f3;
    color: #0ca996;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 700;
  }

  /* =========================
     CONTENT
     ========================= */

  .content {
    padding: 38px;
    max-width: 1250px;
    margin: auto;
  }

  .page-heading {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 25px;
  }

  .eyebrow {
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 1.2px;
    color: #11a997;
    margin: 0 0 8px;
  }

  h1 {
    font-size: 25px;
    margin: 0 0 7px;
  }

  .page-heading p:last-child {
    margin: 0;
    color: #8d9aac;
    font-size: 12px;
  }

  .add-button {
    border: 0;
    background: #11a996;
    color: white;
    padding: 13px 20px;
    border-radius: 8px;
    cursor: pointer;
    font-weight: 700;
  }

  .add-button:hover {
    background: #0d9685;
  }

  /* =========================
     MESSAGE
     ========================= */

  .success-message,
  .error-message {
    padding: 13px 16px;
    border-radius: 8px;
    margin-bottom: 20px;
    font-size: 12px;
  }

  .success-message {
    background: #e8f8f3;
    color: #087e6d;
  }

  .error-message {
    background: #fff0f0;
    color: #c53f3f;
  }

  /* =========================
     STATS
     ========================= */

  .stats {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 15px;
    margin-bottom: 24px;
  }

  .stat-card {
    background: white;
    border: 1px solid #e8edf3;
    border-radius: 12px;
    min-height: 120px;
    padding: 20px;
    display: flex;
    justify-content: space-between;
    box-shadow: 0 5px 20px rgba(30, 50, 80, 0.03);
  }

  .stat-card span {
    display: block;
    color: #8996a8;
    font-size: 10px;
    margin-bottom: 12px;
  }

  .stat-card strong {
    display: block;
    font-size: 24px;
    margin-bottom: 4px;
  }

  .stat-card small {
    color: #9ba6b5;
    font-size: 9px;
  }

  .stat-icon {
    width: 31px;
    height: 31px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 800;
  }

  .purple {
    background: #eee9ff;
    color: #8067dc;
  }

  .green {
    background: #e2f8f1;
    color: #18a887;
  }

  .orange {
    background: #fff1df;
    color: #e59a42;
  }

  .red {
    background: #ffe8e9;
    color: #dc656d;
  }

  /* =========================
     FORM
     ========================= */

  .form-card,
  .table-card {
    background: white;
    border: 1px solid #e8edf3;
    border-radius: 13px;
    margin-bottom: 25px;
    box-shadow: 0 5px 20px rgba(30, 50, 80, 0.03);
  }

  .form-card {
    padding: 25px;
  }

  .form-header {
    display: flex;
    justify-content: space-between;
    margin-bottom: 22px;
  }

  .form-header h2 {
    margin: 0;
    font-size: 18px;
  }

  .close-button {
    border: 0;
    background: #f1f4f7;
    width: 32px;
    height: 32px;
    border-radius: 7px;
    font-size: 20px;
    cursor: pointer;
  }

  .form-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 18px;
  }

  .form-group {
    display: flex;
    flex-direction: column;
    gap: 7px;
  }

  .form-group.full {
    grid-column: 1 / -1;
  }

  label {
    font-size: 11px;
    font-weight: 700;
    color: #59687c;
  }

  input,
  select {
    border: 1px solid #dfe6ed;
    border-radius: 7px;
    padding: 11px 12px;
    outline: none;
    background: white;
    color: #26364e;
  }

  input:focus,
  select:focus {
    border-color: #12b5a3;
  }

  .form-actions {
    margin-top: 22px;
    display: flex;
    justify-content: flex-end;
    gap: 10px;
  }

  .cancel-button,
  .save-button {
    border: 0;
    border-radius: 7px;
    padding: 11px 18px;
    cursor: pointer;
    font-weight: 600;
  }

  .cancel-button {
    background: #edf1f5;
    color: #59687c;
  }

  .save-button {
    background: #11a996;
    color: white;
  }

  /* =========================
     TABLE
     ========================= */

  .table-card {
    padding: 25px;
  }

  .table-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
  }

  .table-header h2 {
    margin: 0 0 6px;
    font-size: 19px;
  }

  .table-header p:last-child {
    margin: 0;
    color: #98a3b2;
    font-size: 11px;
  }

  .count {
    background: #e9f8f5;
    color: #13a08e;
    padding: 8px 12px;
    border-radius: 20px;
    font-size: 10px;
    font-weight: 700;
  }

  .filters {
    margin: 25px 0 20px;
    display: flex;
    justify-content: space-between;
    gap: 15px;
  }

  .search-box {
    width: 55%;
    border: 1px solid #dfe6ed;
    border-radius: 7px;
    display: flex;
    align-items: center;
    padding: 0 12px;
  }

  .search-box span {
    color: #8d99a9;
    font-size: 20px;
  }

  .search-box input {
    border: 0;
    width: 100%;
  }

  .search-box input:focus {
    border: 0;
  }

  .filters select {
    width: 180px;
  }

  .table-wrapper {
    overflow-x: auto;
  }

  table {
    width: 100%;
    border-collapse: collapse;
  }

  th {
    text-align: left;
    color: #8c98a9;
    font-size: 9px;
    letter-spacing: 0.7px;
    padding: 13px 10px;
    border-bottom: 1px solid #edf0f4;
  }

  td {
    padding: 17px 10px;
    border-bottom: 1px solid #f0f2f5;
    font-size: 11px;
    color: #5b697b;
  }

  td.question {
    font-weight: 800;
    font-size: 14px;
    color: #26364e;
  }

  .badge {
    display: inline-block;
    padding: 5px 9px;
    border-radius: 15px;
    font-size: 9px;
    font-weight: 700;
  }

  .badge.easy {
    background: #e3f8f1;
    color: #159c83;
  }

  .badge.medium {
    background: #fff1df;
    color: #d68b2f;
  }

  .badge.hard {
    background: #ffe8e9;
    color: #d25861;
  }

  .actions {
    display: flex;
    gap: 7px;
  }

  .edit-btn,
  .delete-btn {
    border: 0;
    border-radius: 6px;
    padding: 7px 10px;
    cursor: pointer;
    font-size: 10px;
  }

  .edit-btn {
    background: #eaf3ff;
    color: #3875c5;
  }

  .delete-btn {
    background: #fff0f0;
    color: #d4555d;
  }

  .empty {
    text-align: center;
    padding: 55px 20px;
    color: #929dac;
  }

  .empty-icon {
    font-size: 35px;
    color: #bdc7d3;
  }

  .empty h3 {
    color: #536174;
    margin-bottom: 5px;
  }

  .empty p {
    font-size: 11px;
  }

  /* =========================
     RESPONSIVE
     ========================= */

  @media (max-width: 900px) {
    .stats {
      grid-template-columns: repeat(2, 1fr);
    }

    .content {
      padding: 25px;
    }

    .sidebar {
      width: 190px;
    }

    .main {
      margin-left: 190px;
      width: calc(100% - 190px);
    }
  }

  @media (max-width: 650px) {
    .sidebar {
      display: none;
    }

    .main {
      margin-left: 0;
      width: 100%;
    }

    .header {
      padding: 0 18px;
    }

    .content {
      padding: 18px;
    }

    .page-heading {
      flex-direction: column;
      align-items: flex-start;
      gap: 15px;
    }

    .stats {
      grid-template-columns: 1fr;
    }

    .form-grid {
      grid-template-columns: 1fr;
    }

    .form-group.full {
      grid-column: auto;
    }

    .filters {
      flex-direction: column;
    }

    .search-box,
    .filters select {
      width: 100%;
    }

    .profile div:first-child {
      display: none;
    }
  }

</style>