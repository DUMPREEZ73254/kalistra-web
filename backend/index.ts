
import { Elysia, t } from 'elysia';
import { cors } from '@elysia/cors';
import { supabase } from './supabase';

type Difficulty = 'Mudah' | 'Sedang' | 'Sulit';

function isValidOperands(first: number, second: number): boolean {
  return (
    Number.isInteger(first) &&
    Number.isInteger(second) &&
    first >= 1 &&
    first <= 10 &&
    second >= 1 &&
    second <= 10
  );
}

function getTopic(difficulty: Difficulty): string {
  if (difficulty === 'Mudah') return 'Perkalian dasar';
  if (difficulty === 'Sedang') return 'Perkalian menengah';
  return 'Perkalian lanjutan';
}

function getId(value: string): number | null {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

const questionSchema = t.Object({
  first: t.Number(),
  second: t.Number(),
  difficulty: t.Union([
    t.Literal('Mudah'),
    t.Literal('Sedang'),
    t.Literal('Sulit')
  ])
});

const app = new Elysia()
  .use(
    cors({
      origin: [
        'http://localhost:5173',
        'https://kalistra-web.onrender.com'
      ],
      methods: ['GET', 'POST', 'PUT', 'DELETE']
    })
  )

  // CEK STATUS API
  .get('/', () => ({
    message: 'KALISTRA API berhasil dijalankan!',
    status: 'success'
  }))

  // TEST KONEKSI DATABASE
  .get('/api/test-db', async ({ set }) => {
    const { data, error } = await supabase
      .from('questions')
      .select('*')
      .limit(5);

    if (error) {
      console.error('Supabase error:', error);
      set.status = 500;
      return { status: 'error', message: error.message };
    }

    return {
      status: 'success',
      message: 'KALISTRA berhasil terhubung ke Supabase!',
      totalData: data.length,
      data
    };
  })

  // READ: mengambil semua soal
  .get('/api/questions', async ({ set }) => {
    const { data, error } = await supabase
      .from('questions')
      .select('*')
      .order('id', { ascending: false });

    if (error) {
      console.error('Gagal mengambil soal:', error);
      set.status = 500;
      return { message: error.message };
    }

    return data;
  })

  // READ: mengambil soal berdasarkan ID
  .get('/api/questions/:id', async ({ params, set }) => {
    const id = getId(params.id);

    if (id === null) {
      set.status = 400;
      return { message: 'ID soal tidak valid.' };
    }

    const { data, error } = await supabase
      .from('questions')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('Gagal mengambil soal:', error);
      set.status = 500;
      return { message: error.message };
    }

    if (!data) {
      set.status = 404;
      return { message: 'Soal tidak ditemukan.' };
    }

    return data;
  })

  // CREATE: menambahkan soal
  .post(
    '/api/questions',
    async ({ body, set }) => {
      if (!isValidOperands(body.first, body.second)) {
        set.status = 400;
        return {
          message: 'Angka harus berupa bilangan bulat dari 1 sampai 10.'
        };
      }

      const { data, error } = await supabase
        .from('questions')
        .insert({
          first: body.first,
          second: body.second,
          answer: body.first * body.second,
          difficulty: body.difficulty,
          topic: getTopic(body.difficulty)
        })
        .select()
        .single();

      if (error) {
        console.error('Gagal menambahkan soal:', error);
        set.status = 500;
        return { message: error.message };
      }

      set.status = 201;
      return data;
    },
    { body: questionSchema }
  )

  // UPDATE: memperbarui soal
  .put(
    '/api/questions/:id',
    async ({ params, body, set }) => {
      const id = getId(params.id);

      if (id === null) {
        set.status = 400;
        return { message: 'ID soal tidak valid.' };
      }

      if (!isValidOperands(body.first, body.second)) {
        set.status = 400;
        return {
          message: 'Angka harus berupa bilangan bulat dari 1 sampai 10.'
        };
      }

      const { data, error } = await supabase
        .from('questions')
        .update({
          first: body.first,
          second: body.second,
          answer: body.first * body.second,
          difficulty: body.difficulty,
          topic: getTopic(body.difficulty)
        })
        .eq('id', id)
        .select()
        .maybeSingle();

      if (error) {
        console.error('Gagal memperbarui soal:', error);
        set.status = 500;
        return { message: error.message };
      }

      if (!data) {
        set.status = 404;
        return { message: 'Soal tidak ditemukan.' };
      }

      return data;
    },
    { body: questionSchema }
  )

  // DELETE: menghapus soal
  .delete('/api/questions/:id', async ({ params, set }) => {
    const id = getId(params.id);

    if (id === null) {
      set.status = 400;
      return { message: 'ID soal tidak valid.' };
    }

    const { data, error } = await supabase
      .from('questions')
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle();

    if (error) {
      console.error('Gagal menghapus soal:', error);
      set.status = 500;
      return { message: error.message };
    }

    if (!data) {
      set.status = 404;
      return { message: 'Soal tidak ditemukan.' };
    }

    return {
      message: 'Soal berhasil dihapus.',
      id: data.id
    };
  })

  .listen(3000);

console.log('KALISTRA API berjalan di http://localhost:3000');
