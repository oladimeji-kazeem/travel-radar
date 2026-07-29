-- Create storage bucket for article images
INSERT INTO storage.buckets (id, name, public) VALUES ('article-images', 'article-images', true);

-- Allow authenticated users with admin/content_manager role to upload
CREATE POLICY "Admins and CMs can upload article images"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'article-images' AND
  (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'content_manager'))
);

-- Allow authenticated admins/CMs to update
CREATE POLICY "Admins and CMs can update article images"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'article-images' AND
  (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'content_manager'))
);

-- Allow authenticated admins/CMs to delete
CREATE POLICY "Admins and CMs can delete article images"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'article-images' AND
  (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'content_manager'))
);

-- Allow public read access
CREATE POLICY "Article images are publicly accessible"
ON storage.objects FOR SELECT TO public
USING (bucket_id = 'article-images');