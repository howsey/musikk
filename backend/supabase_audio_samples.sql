-- ============================================================================
-- AETHER GESTURE SYNTH — CUSTOM AUDIO SAMPLES (UPLOAD .MP3 / .WAV)
-- Jalankan SQL ini di Supabase -> SQL Editor -> New query -> Run
-- Membuat bucket Supabase Storage 'audio-samples' + tabel public.user_samples
-- ============================================================================

-- Pastikan helper WIB tersedia (jika belum pernah menjalankan tracking SQL)
CREATE OR REPLACE FUNCTION public.to_wib_text(ts TIMESTAMPTZ DEFAULT NOW())
RETURNS TEXT AS $$
BEGIN
  IF ts IS NULL THEN
    RETURN NULL;
  END IF;
  RETURN to_char(ts AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD HH24:MI:SS') || ' WIB';
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- ============================================================================
-- 1. TABEL public.user_samples (Metadata file audio untuk Tone.Sampler)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_samples (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  base_note TEXT NOT NULL DEFAULT 'C4', -- Nada dasar sample (misal C4, A3) agar Tone.Sampler bisa pitch-shift chord
  file_path TEXT NOT NULL UNIQUE,       -- Path di bucket audio-samples: <user_id>/<uuid>.<ext>
  file_url TEXT NOT NULL,               -- Public URL untuk langsung dimainkan di frontend
  mime_type TEXT NOT NULL,
  file_size_bytes INTEGER NOT NULL,
  is_public BOOLEAN NOT NULL DEFAULT TRUE,
  created_at_wib TEXT NOT NULL DEFAULT public.to_wib_text(NOW()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_samples_user_id ON public.user_samples(user_id);
CREATE INDEX IF NOT EXISTS idx_user_samples_is_public ON public.user_samples(is_public);
CREATE INDEX IF NOT EXISTS idx_user_samples_created_at ON public.user_samples(created_at DESC);

ALTER TABLE public.user_samples ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public samples are viewable by everyone" ON public.user_samples;
CREATE POLICY "Public samples are viewable by everyone"
ON public.user_samples FOR SELECT
USING (is_public = TRUE OR auth.uid() = user_id);

DROP POLICY IF EXISTS "Logged-in users can insert their own samples" ON public.user_samples;
CREATE POLICY "Logged-in users can insert their own samples"
ON public.user_samples FOR INSERT
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own samples" ON public.user_samples;
CREATE POLICY "Users can update their own samples"
ON public.user_samples FOR UPDATE
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own samples" ON public.user_samples;
CREATE POLICY "Users can delete their own samples"
ON public.user_samples FOR DELETE
USING (auth.uid() = user_id);

-- ============================================================================
-- 2. SUPABASE STORAGE BUCKET 'audio-samples' + RLS POLICIES
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'audio-samples',
  'audio-samples',
  TRUE,
  5242880, -- Maksimal 5 MB
  ARRAY['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/wave']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Siapa saja boleh memutar/mengunduh file audio dari bucket 'audio-samples'
DROP POLICY IF EXISTS "Public read access for audio-samples" ON storage.objects;
CREATE POLICY "Public read access for audio-samples"
ON storage.objects FOR SELECT
USING (bucket_id = 'audio-samples');

-- User login hanya boleh upload ke folder miliknya sendiri (<user_id>/namafile.mp3)
DROP POLICY IF EXISTS "Users can upload to their own folder in audio-samples" ON storage.objects;
CREATE POLICY "Users can upload to their own folder in audio-samples"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'audio-samples'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- User login hanya boleh menghapus file di folder miliknya sendiri
DROP POLICY IF EXISTS "Users can delete their own files in audio-samples" ON storage.objects;
CREATE POLICY "Users can delete their own files in audio-samples"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'audio-samples'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
