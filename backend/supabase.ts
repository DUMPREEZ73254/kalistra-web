
import { createClient } from '@supabase/supabase-js';

// Mengambil konfigurasi dari file .env
const supabaseUrl = Bun.env.SUPABASE_URL;
const supabaseSecretKey = Bun.env.SUPABASE_SECRET_KEY;

// Memastikan konfigurasi tersedia
if (!supabaseUrl || !supabaseSecretKey) {
  throw new Error(
    'SUPABASE_URL atau SUPABASE_SECRET_KEY belum diatur di file .env'
  );
}

// Membuat koneksi Supabase khusus backend
export const supabase = createClient(
  supabaseUrl,
  supabaseSecretKey,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  }
);

console.log('Koneksi Supabase berhasil diinisialisasi!');
