CREATE POLICY "Gallery photo files are readable"
ON storage.objects FOR SELECT TO anon, authenticated
USING (
  bucket_id = 'photos'
  AND EXISTS (SELECT 1 FROM public.photos p WHERE p.storage_path = storage.objects.name)
);