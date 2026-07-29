import { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { ArrowLeft, Save, Upload, X, Image as ImageIcon } from "lucide-react";
import FirebaseBackground from "@/components/FirebaseBackground";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

interface ArticleEditorProps {
  article?: any;
  onClose: () => void;
}

const ArticleEditor = ({ article, onClose }: ArticleEditorProps) => {
  const { user } = useAuth();
  const [title, setTitle] = useState(article?.title || "");
  const [slug, setSlug] = useState(article?.slug || "");
  const [excerpt, setExcerpt] = useState(article?.excerpt || "");
  const [content, setContent] = useState(article?.content || "");
  const [imageUrl, setImageUrl] = useState(article?.image_url || "");
  const [categoryId, setCategoryId] = useState(article?.category_id || "");
  const [isPublished, setIsPublished] = useState(article?.is_published || false);
  const [seoTitle, setSeoTitle] = useState(article?.seo_title || "");
  const [seoDescription, setSeoDescription] = useState(article?.seo_description || "");
  const [seoKeywords, setSeoKeywords] = useState(article?.seo_keywords || "");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (!article && title) {
      setSlug(
        title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "")
      );
    }
  }, [title, article]);

  const handleSave = async () => {
    if (!title.trim() || !slug.trim()) {
      toast.error("Title and slug are required");
      return;
    }
    setSaving(true);
    try {
      const articleData = {
        title,
        slug,
        excerpt: excerpt || null,
        content: content || null,
        image_url: imageUrl || null,
        category_id: categoryId || null,
        author_id: user?.id,
        author_name: user?.user_metadata?.full_name || user?.email,
        is_published: isPublished,
        published_at: isPublished ? (article?.published_at || new Date().toISOString()) : null,
        seo_title: seoTitle || null,
        seo_description: seoDescription || null,
        seo_keywords: seoKeywords || null,
      };

      if (article) {
        const { error } = await supabase.from("articles").update(articleData).eq("id", article.id);
        if (error) throw error;
        toast.success("Article updated!");
      } else {
        const { error } = await supabase.from("articles").insert(articleData);
        if (error) throw error;
        toast.success("Article created!");
      }
      onClose();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const inputClass = "w-full px-4 py-3 bg-muted border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/30 text-foreground placeholder:text-muted-foreground";

  return (
    <div className="min-h-screen relative">
      <FirebaseBackground />
      <Navbar />
      <main className="container py-8 max-w-3xl">
        <button onClick={onClose} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </button>

        <div className="bg-card rounded-2xl border border-border p-6 md:p-8">
          <h1 className="font-heading font-extrabold text-2xl text-foreground mb-6">
            {article ? "Edit Article" : "New Article"}
          </h1>

          <div className="flex flex-col gap-5">
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Title *</label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} placeholder="Article title" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Slug *</label>
              <input type="text" value={slug} onChange={(e) => setSlug(e.target.value)} className={inputClass} placeholder="article-slug" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Category</label>
              <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={inputClass}>
                <option value="">Select category</option>
                {categories?.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Article Image</label>
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (file.size > 5 * 1024 * 1024) {
                    toast.error("Image must be under 5MB");
                    return;
                  }
                  setUploading(true);
                  try {
                    const ext = file.name.split(".").pop();
                    const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
                    const { error } = await supabase.storage.from("article-images").upload(path, file);
                    if (error) throw error;
                    const { data: urlData } = supabase.storage.from("article-images").getPublicUrl(path);
                    setImageUrl(urlData.publicUrl);
                    toast.success("Image uploaded!");
                  } catch (err: any) {
                    toast.error(err.message || "Upload failed");
                  } finally {
                    setUploading(false);
                  }
                }}
              />
              {imageUrl ? (
                <div className="relative rounded-xl overflow-hidden border border-border">
                  <img src={imageUrl} alt="Preview" className="w-full max-h-48 object-cover" />
                  <button
                    type="button"
                    onClick={() => setImageUrl("")}
                    className="absolute top-2 right-2 p-1.5 bg-background/80 backdrop-blur rounded-lg text-muted-foreground hover:text-destructive transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="w-full flex flex-col items-center justify-center gap-2 py-8 border-2 border-dashed border-border rounded-xl text-muted-foreground hover:border-primary/50 hover:text-primary transition-colors"
                >
                  {uploading ? (
                    <span className="text-sm">Uploading...</span>
                  ) : (
                    <>
                      <Upload className="w-6 h-6" />
                      <span className="text-sm">Click to upload image</span>
                      <span className="text-xs">Max 5MB · JPG, PNG, WebP</span>
                    </>
                  )}
                </button>
              )}
              <p className="text-xs text-muted-foreground mt-1.5">Or paste a URL:</p>
              <input type="url" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className={`${inputClass} mt-1`} placeholder="https://..." />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Excerpt</label>
              <textarea value={excerpt} onChange={(e) => setExcerpt(e.target.value)} className={`${inputClass} min-h-[80px] resize-y`} placeholder="Brief summary..." />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Content</label>
              <textarea value={content} onChange={(e) => setContent(e.target.value)} className={`${inputClass} min-h-[250px] resize-y`} placeholder="Full article content..." />
            </div>

            <div className="border-t border-border pt-6 mt-2">
              <h3 className="font-heading font-bold text-lg text-foreground mb-4">SEO Settings</h3>
              <div className="flex flex-col gap-5">
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">SEO Title</label>
                  <input type="text" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} className={inputClass} placeholder="Custom title for search engines (optional)" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">SEO Description</label>
                  <textarea value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} className={`${inputClass} min-h-[80px] resize-y`} placeholder="Meta description for search results (optional)" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">SEO Keywords</label>
                  <input type="text" value={seoKeywords} onChange={(e) => setSeoKeywords(e.target.value)} className={inputClass} placeholder="Comma-separated keywords (optional)" />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <input type="checkbox" id="published" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} className="w-4 h-4 accent-primary" />
              <label htmlFor="published" className="text-sm font-medium text-foreground">Publish immediately</label>
            </div>
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 w-full py-3 bg-primary text-primary-foreground font-semibold rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? "Saving..." : article ? "Update Article" : "Create Article"}
            </button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default ArticleEditor;
