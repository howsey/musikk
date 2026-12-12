import express from 'express';
import multer from 'multer';
import crypto from 'crypto';
import path from 'path';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import { uploadRateLimiter } from '../middleware/rateLimit.js';
import { formatWIB } from '../utils/time.js';

const router = express.Router();

const BUCKET_NAME = 'audio-samples';
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOTE_REGEX = /^[A-G](#|b)?[1-6]$/;

const ALLOWED_EXTENSIONS = new Set(['.mp3', '.wav']);
const ALLOWED_MIME_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/wave'
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mime = (file.mimetype || '').toLowerCase();

    if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIME_TYPES.has(mime)) {
      return cb(new Error('Format file tidak didukung. Hanya menerima file .mp3 atau .wav.'));
    }
    cb(null, true);
  }
});

/**
 * Cek magic bytes file audio untuk memastikan file benar-benar MP3 atau WAV (bukan file lain yang di-rename)
 */
function hasValidAudioSignature(buffer, ext) {
  if (!buffer || buffer.length < 12) return false;

  if (ext === '.wav') {
    const riff = buffer.subarray(0, 4).toString('ascii');
    const wave = buffer.subarray(8, 12).toString('ascii');
    return riff === 'RIFF' && wave === 'WAVE';
  }

  if (ext === '.mp3') {
    // MP3 dengan ID3v2 tag ("ID3") atau MPEG audio frame sync (0xFF 0xE0..0xFF)
    const id3 = buffer.subarray(0, 3).toString('ascii');
    const isFrameSync = buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0;
    return id3 === 'ID3' || isFrameSync;
  }

  return false;
}

function handleSingleAudioUpload(req, res, next) {
  upload.single('audio')(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          error: 'Ukuran file terlalu besar. Maksimal ukuran file audio adalah 5 MB.'
        });
      }
      return res.status(400).json({ error: `Gagal memproses file upload: ${err.message}` });
    }

    return res.status(400).json({ error: err.message });
  });
}

function parseBooleanField(value, defaultValue = true) {
  if (value === undefined || value === null || value === '') return defaultValue;
  if (typeof value === 'boolean') return value;
  const normalized = String(value).trim().toLowerCase();
  if (normalized === 'true' || normalized === '1') return true;
  if (normalized === 'false' || normalized === '0') return false;
  return null;
}

/**
 * GET /api/samples
 * Mengambil semua audio sample publik (+ sample pribadi jika login)
 * Query opsional: ?mine=true, ?search=kata
 */
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { mine, search } = req.query;

    if (mine === 'true' && !req.user) {
      return res.status(401).json({
        error: 'Silakan login terlebih dahulu untuk melihat daftar suara milik Anda.'
      });
    }

    let query = req.supabase
      .from('user_samples')
      .select('*')
      .order('created_at', { ascending: false });

    if (mine === 'true' && req.user) {
      query = query.eq('user_id', req.user.id);
    }

    if (search && typeof search === 'string' && search.trim()) {
      query = query.ilike('name', `%${search.trim()}%`);
    }

    const { data, error } = await query;

    if (error) {
      console.error('[Samples] Fetch error:', error.message);
      return res.status(500).json({
        error: 'Gagal mengambil daftar audio sample.',
        details: error.message
      });
    }

    return res.json({
      count: data.length,
      samples: data
    });
  } catch (err) {
    console.error('GET /api/samples error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  }
});

/**
 * GET /api/samples/:id
 * Mengambil detail 1 audio sample (termasuk file_url & base_note untuk Tone.Sampler)
 */
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!UUID_REGEX.test(id)) {
      return res.status(400).json({ error: 'Format ID sample tidak valid (harus UUID).' });
    }

    const { data, error } = await req.supabase
      .from('user_samples')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      return res.status(500).json({
        error: 'Gagal mengambil detail audio sample.',
        details: error.message
      });
    }

    if (!data) {
      return res.status(404).json({ error: 'Audio sample tidak ditemukan.' });
    }

    return res.json({ sample: data });
  } catch (err) {
    console.error('GET /api/samples/:id error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  }
});

/**
 * POST /api/samples (Wajib Login, multipart/form-data)
 * Fields:
 * - audio (file .mp3 / .wav, maks 5 MB) [wajib]
 * - name (nama suara, 1-80 karakter) [wajib]
 * - base_note (opsional, default 'C4', contoh: 'C4', 'A3', 'F#4')
 * - description (opsional, maks 300 karakter)
 * - is_public (opsional, 'true'/'false', default true)
 */
router.post('/', requireAuth, uploadRateLimiter, handleSingleAudioUpload, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: 'File audio wajib diupload menggunakan field form-data bernama "audio" (.mp3 atau .wav).'
      });
    }

    const name = String(req.body?.name ?? '').trim();
    if (!name || name.length > 80) {
      return res.status(400).json({
        error: 'name wajib diisi (1-80 karakter).'
      });
    }

    const baseNote = String(req.body?.base_note ?? 'C4').trim();
    if (!NOTE_REGEX.test(baseNote)) {
      return res.status(400).json({
        error: 'Format base_note tidak valid. Contoh yang benar: C4, A3, F#4, Bb3 (oktaf 1-6).'
      });
    }

    const description = req.body?.description
      ? String(req.body.description).trim().slice(0, 300)
      : null;

    const isPublic = parseBooleanField(req.body?.is_public, true);
    if (isPublic === null) {
      return res.status(400).json({ error: 'is_public harus berupa true atau false.' });
    }

    const ext = path.extname(req.file.originalname || '').toLowerCase();
    if (!hasValidAudioSignature(req.file.buffer, ext)) {
      return res.status(400).json({
        error: 'Isi file tidak valid sebagai audio .mp3 atau .wav.'
      });
    }

    const normalizedMime = ext === '.wav' ? 'audio/wav' : 'audio/mpeg';
    const filePath = `${req.user.id}/${crypto.randomUUID()}${ext}`;

    // 1. Upload file ke Supabase Storage (folder milik user sesuai RLS)
    const { error: uploadError } = await req.supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, req.file.buffer, {
        contentType: normalizedMime,
        upsert: false
      });

    if (uploadError) {
      console.error('[Samples] Storage upload error:', uploadError.message);
      return res.status(500).json({
        error: 'Gagal mengupload file audio ke Supabase Storage.',
        details: uploadError.message
      });
    }

    // 2. Dapatkan public URL untuk diputar di frontend (Tone.Sampler)
    const { data: urlData } = req.supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(filePath);

    const createdAtWib = formatWIB();

    // 3. Simpan metadata ke tabel public.user_samples
    const { data: created, error: dbError } = await req.supabase
      .from('user_samples')
      .insert({
        user_id: req.user.id,
        name,
        description,
        base_note: baseNote,
        file_path: filePath,
        file_url: urlData.publicUrl,
        mime_type: normalizedMime,
        file_size_bytes: req.file.size,
        is_public: isPublic,
        created_at_wib: createdAtWib
      })
      .select('*')
      .single();

    if (dbError) {
      // Rollback: hapus file dari storage agar tidak ada file yatim (orphan file)
      await req.supabase.storage.from(BUCKET_NAME).remove([filePath]);
      console.error('[Samples] DB insert error:', dbError.message);
      return res.status(500).json({
        error: 'Gagal menyimpan metadata audio sample ke database.',
        details: dbError.message
      });
    }

    return res.status(201).json({
      message: 'File audio berhasil diupload dan disimpan!',
      sample: created
    });
  } catch (err) {
    console.error('POST /api/samples error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan pada server saat upload audio.' });
  }
});

/**
 * PUT /api/samples/:id (Wajib Login & hanya pemilik)
 * Edit metadata: { name?, description?, base_note?, is_public? }
 */
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!UUID_REGEX.test(id)) {
      return res.status(400).json({ error: 'Format ID sample tidak valid (harus UUID).' });
    }

    const updates = {};

    if (req.body?.name !== undefined) {
      const name = String(req.body.name).trim();
      if (!name || name.length > 80) {
        return res.status(400).json({ error: 'name harus berupa teks 1-80 karakter.' });
      }
      updates.name = name;
    }

    if (req.body?.description !== undefined) {
      updates.description = req.body.description
        ? String(req.body.description).trim().slice(0, 300)
        : null;
    }

    if (req.body?.base_note !== undefined) {
      const baseNote = String(req.body.base_note).trim();
      if (!NOTE_REGEX.test(baseNote)) {
        return res.status(400).json({
          error: 'Format base_note tidak valid. Contoh: C4, A3, F#4.'
        });
      }
      updates.base_note = baseNote;
    }

    if (req.body?.is_public !== undefined) {
      const isPublic = parseBooleanField(req.body.is_public, null);
      if (isPublic === null) {
        return res.status(400).json({ error: 'is_public harus berupa true atau false.' });
      }
      updates.is_public = isPublic;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'Tidak ada field yang diubah.' });
    }

    updates.updated_at = new Date().toISOString();

    const { data: updated, error } = await req.supabase
      .from('user_samples')
      .update(updates)
      .eq('id', id)
      .eq('user_id', req.user.id)
      .select('*')
      .maybeSingle();

    if (error) {
      return res.status(500).json({
        error: 'Gagal memperbarui audio sample.',
        details: error.message
      });
    }

    if (!updated) {
      return res.status(404).json({
        error: 'Audio sample tidak ditemukan atau Anda tidak memiliki izin untuk mengeditnya.'
      });
    }

    return res.json({
      message: 'Audio sample berhasil diperbarui!',
      sample: updated
    });
  } catch (err) {
    console.error('PUT /api/samples/:id error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  }
});

/**
 * DELETE /api/samples/:id (Wajib Login & hanya pemilik)
 * Menghapus metadata di DB sekaligus file audio di Supabase Storage
 */
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!UUID_REGEX.test(id)) {
      return res.status(400).json({ error: 'Format ID sample tidak valid (harus UUID).' });
    }

    const { data: deleted, error } = await req.supabase
      .from('user_samples')
      .delete()
      .eq('id', id)
      .eq('user_id', req.user.id)
      .select('id, name, file_path')
      .maybeSingle();

    if (error) {
      return res.status(500).json({
        error: 'Gagal menghapus audio sample.',
        details: error.message
      });
    }

    if (!deleted) {
      return res.status(404).json({
        error: 'Audio sample tidak ditemukan atau Anda tidak memiliki izin untuk menghapusnya.'
      });
    }

    // Hapus file fisik di Supabase Storage
    if (deleted.file_path) {
      const { error: storageErr } = await req.supabase.storage
        .from(BUCKET_NAME)
        .remove([deleted.file_path]);

      if (storageErr) {
        console.warn('[Samples] Gagal menghapus file di storage:', storageErr.message);
      }
    }

    return res.json({
      message: `Audio sample "${deleted.name}" berhasil dihapus.`,
      deleted: { id: deleted.id, name: deleted.name }
    });
  } catch (err) {
    console.error('DELETE /api/samples/:id error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  }
});

export default router;
