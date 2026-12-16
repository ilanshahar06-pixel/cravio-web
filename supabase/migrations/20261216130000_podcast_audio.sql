-- Cravio Pod studio voices: each line's neural-voice MP3, written only by the server
-- (service role) and played from its public URL inside the episode player.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('podcast-audio', 'podcast-audio', true, 10485760, ARRAY['audio/mpeg'])
ON CONFLICT (id) DO NOTHING;
