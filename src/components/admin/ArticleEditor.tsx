import { useState, useEffect, useRef, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { ArrowLeft, Save, Upload, X } from "lucide-react";
import FirebaseBackground from "@/components/FirebaseBackground";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';

interface ArticleEditorProps {
  article?: any;
  onClose: () => void;
}

const ArticleEditor = ({ article, onClose }: ArticleEditorProps) => {
  const { user, isAdmin, isContentManager, isRegionalEditor } = useAuth();
  const [title, setTitle] = useState(article?.title || "");
  const [slug, setSlug] = useState(article?.slug || "");
  const [excerpt, setExcerpt] = useState(article?.excerpt || "");
  const [content, setContent] = useState(article?.content || "");
  const [imageUrl, setImageUrl] = useState(article?.image_url || "");
  
  // Category parent/child states
  const [parentCategoryId, setParentCategoryId] = useState("");
  const [subcategoryId, setSubcategoryId] = useState("");

  const [isPublished, setIsPublished] = useState(article?.is_published || false);
  const [submitForApproval, setSubmitForApproval] = useState(article?.status === "pending");
  
  const [seoTitle, setSeoTitle] = useState(article?.seo_title || "");
  const [seoDescription, setSeoDescription] = useState(article?.seo_description || "");
  const [seoKeywords, setSeoKeywords] = useState(article?.seo_keywords || "");
  const [saving, setSaving] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const quillRef = useRef<ReactQuill>(null);

  const canPublish = isAdmin || isContentManager || isRegionalEditor;

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("id, name, slug, parent_id").order("name");
      if (error) throw error;
      return data;
    },
  });

  // Set Category and Subcategory selection when editing an article
  useEffect(() => {
    if (categories && article?.category_id) {
      const activeCat = categories.find(c => c.id === article.category_id);
      if (activeCat) {
        if (activeCat.parent_id) {
          setParentCategoryId(activeCat.parent_id);
          setSubcategoryId(activeCat.id);
        } else {
          setParentCategoryId(activeCat.id);
          setSubcategoryId("");
        }
      }
    }
  }, [categories, article]);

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
    
    const finalCategory = subcategoryId || parentCategoryId;
    if (!finalCategory) {
      toast.error("Please select a category");
      return;
    }

    setSaving(true);
    try {
      const status = canPublish 
        ? (isPublished ? 'published' : 'draft')
        : (submitForApproval ? 'pending' : 'draft');

      const articleData = {
        title,
        slug,
        excerpt: excerpt || null,
        content: content || null,
        image_url: imageUrl || null,
        category_id: finalCategory,
        author_id: user?.id,
        author_name: user?.user_metadata?.full_name || user?.email,
        is_published: canPublish ? isPublished : false,
        status: status,
        published_at: canPublish && isPublished ? (article?.published_at || new Date().toISOString()) : null,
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

  const handleReject = async () => {
    setRejecting(true);
    try {
      const { error } = await supabase
        .from("articles")
        .update({ status: 'rejected', is_published: false, published_at: null })
        .eq("id", article.id);
      
      if (error) throw error;
      toast.success("Article draft rejected and returned to author.");
      onClose();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setRejecting(false);
    }
  };

  const imageHandler = () => {
    const input = document.createElement('input');
    input.setAttribute('type', 'file');
    input.setAttribute('accept', 'image/*');
    input.click();

    input.onchange = async () => {
      const file = input.files ? input.files[0] : null;
      if (!file) return;

      if (file.size > 5 * 1024 * 1024) {
        toast.error("Image must be under 5MB");
        return;
      }

      toast.loading("Uploading image...", { id: "editor-upload" });
      try {
        const ext = file.name.split(".").pop();
        const path = `editor/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error } = await supabase.storage.from("article-images").upload(path, file);
        if (error) throw error;

        const { data: urlData } = supabase.storage.from("article-images").getPublicUrl(path);
        
        const quill = quillRef.current?.getEditor();
        if (quill) {
          const range = quill.getSelection(true);
          quill.insertEmbed(range.index, 'image', urlData.publicUrl);
          quill.setSelection(range.index + 1, 0);
        }
        toast.success("Image added!", { id: "editor-upload" });
      } catch (err: any) {
        toast.error(err.message || "Upload failed", { id: "editor-upload" });
      }
    };
  };

  const modules = useMemo(() => ({
    toolbar: {
      container: [
        [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
        ['bold', 'italic', 'underline', 'strike', 'blockquote'],
        [{ 'list': 'ordered'}, { 'list': 'bullet' }, { 'indent': '-1'}, { 'indent': '+1' }],
        ['link', 'image', 'video'],
        ['clean']
      ],
      handlers: {
        image: imageHandler
      }
    }
  }), []);

  const formats = [
    'header',
    'bold', 'italic', 'underline', 'strike', 'blockquote',
    'list', 'bullet', 'indent',
    'link', 'image', 'video'
  ];

  const inputClass = "w-full px-4 py-3 bg-muted border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/30 text-foreground placeholder:text-muted-foreground";

  // Check if selected parent category has subcategories
  const hasSubcategories = categories?.some(c => c.parent_id === parentCategoryId);

  return (
    <div className="min-h-screen relative">
      <FirebaseBackground />
      <Navbar />
      <main className="container py-8 max-w-4xl">
        <button onClick={onClose} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </button>

        <div className="bg-card rounded-2xl border border-border p-6 md:p-8 shadow-sm">
          <h1 className="font-heading font-extrabold text-2xl text-foreground mb-6">
            {article ? "Edit Article" : "New Article"}
          </h1>

          <div className="flex flex-col gap-6">
            <div>
              <label className="text-sm font-semibold text-foreground mb-2 block">Title *</label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} placeholder="Article title" />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="text-sm font-semibold text-foreground mb-2 block">Slug *</label>
                <input type="text" value={slug} onChange={(e) => setSlug(e.target.value)} className={inputClass} placeholder="article-slug" />
              </div>
              <div>
                <label className="text-sm font-semibold text-foreground mb-2 block">Category *</label>
                <select 
                  value={parentCategoryId} 
                  onChange={(e) => {
                    setParentCategoryId(e.target.value);
                    setSubcategoryId("");
                  }} 
                  className={inputClass}
                >
                  <option value="">Select Category (Menu)</option>
                  {categories?.filter(c => !c.parent_id).map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {hasSubcategories && (
              <div>
                <label className="text-sm font-semibold text-foreground mb-2 block">Subcategory *</label>
                <select 
                  value={subcategoryId} 
                  onChange={(e) => setSubcategoryId(e.target.value)} 
                  className={inputClass}
                >
                  <option value="">Select Subcategory (Submenu)</option>
                  {categories?.filter(c => c.parent_id === parentCategoryId).map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="text-sm font-semibold text-foreground mb-2 block">Cover Image</label>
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
                    toast.success("Cover image uploaded!");
                  } catch (err: any) {
                    toast.error(err.message || "Upload failed");
                  } finally {
                    setUploading(false);
                  }
                }}
              />
              {imageUrl ? (
                <div className="relative rounded-xl overflow-hidden border border-border group">
                  <img src={imageUrl} alt="Preview" className="w-full max-h-64 object-cover" />
                  <button
                    type="button"
                    onClick={() => setImageUrl("")}
                    className="absolute top-2 right-2 p-1.5 bg-background/80 backdrop-blur rounded-lg text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="w-full flex flex-col items-center justify-center gap-2 py-8 border-2 border-dashed border-border rounded-xl text-muted-foreground hover:border-primary/50 hover:bg-muted/50 hover:text-primary transition-all"
                >
                  {uploading ? (
                    <span className="text-sm font-medium">Uploading...</span>
                  ) : (
                    <>
                      <Upload className="w-6 h-6 mb-2" />
                      <span className="text-sm font-semibold">Click to upload cover image</span>
                      <span className="text-xs">Max 5MB · JPG, PNG, WebP</span>
                    </>
                  )}
                </button>
              )}
              <div className="mt-3 flex items-center gap-2">
                <span className="text-xs text-muted-foreground font-medium shrink-0">Or paste URL:</span>
                <input type="url" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className="w-full px-3 py-1.5 bg-muted/50 border border-border rounded-lg text-xs outline-none focus:ring-1 focus:ring-primary/50" placeholder="https://..." />
              </div>
            </div>

            <div>
              <label className="text-sm font-semibold text-foreground mb-2 block">Excerpt</label>
              <textarea value={excerpt} onChange={(e) => setExcerpt(e.target.value)} className={`${inputClass} min-h-[100px] resize-y`} placeholder="A brief, engaging summary of the article..." />
            </div>

            <div>
              <label className="text-sm font-semibold text-foreground mb-2 block">Full Content *</label>
              <div className="bg-background rounded-xl overflow-hidden border border-border focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/50 transition-all">
                <ReactQuill 
                  ref={quillRef}
                  theme="snow"
                  value={content}
                  onChange={setContent}
                  modules={modules}
                  formats={formats}
                  className="h-[400px] flex flex-col [&_.ql-toolbar]:border-none [&_.ql-toolbar]:bg-muted/30 [&_.ql-container]:border-none [&_.ql-container]:text-base [&_.ql-editor]:min-h-[350px]"
                  placeholder="Write your beautiful article here..."
                />
              </div>
            </div>

            <div className="border-t border-border pt-6 mt-4">
              <h3 className="font-heading font-bold text-lg text-foreground mb-4">SEO Settings</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                  <label className="text-sm font-semibold text-foreground mb-2 block">SEO Title</label>
                  <input type="text" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} className={inputClass} placeholder="Custom title for search engines" />
                </div>
                <div>
                  <label className="text-sm font-semibold text-foreground mb-2 block">SEO Keywords</label>
                  <input type="text" value={seoKeywords} onChange={(e) => setSeoKeywords(e.target.value)} className={inputClass} placeholder="aviation, travel, news..." />
                </div>
              </div>
              <div>
                <label className="text-sm font-semibold text-foreground mb-2 block">SEO Description</label>
                <textarea value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} className={`${inputClass} min-h-[80px] resize-y`} placeholder="Meta description for search results" />
              </div>
            </div>

            {canPublish ? (
              <div className="flex items-center gap-3 bg-muted/30 p-4 rounded-xl border border-border mt-2">
                <input 
                  type="checkbox" 
                  id="published" 
                  checked={isPublished} 
                  onChange={(e) => setIsPublished(e.target.checked)} 
                  className="w-5 h-5 accent-primary rounded cursor-pointer" 
                />
                <label htmlFor="published" className="text-sm font-semibold text-foreground cursor-pointer select-none">
                  Publish immediately (Goes live on site)
                </label>
              </div>
            ) : (
              <div className="flex items-center gap-3 bg-muted/30 p-4 rounded-xl border border-border mt-2">
                <input 
                  type="checkbox" 
                  id="submitApproval" 
                  checked={submitForApproval} 
                  onChange={(e) => setSubmitForApproval(e.target.checked)} 
                  className="w-5 h-5 accent-primary rounded cursor-pointer" 
                />
                <label htmlFor="submitApproval" className="text-sm font-semibold text-foreground cursor-pointer select-none">
                  Submit for Approval (Requires manager review)
                </label>
              </div>
            )}

            <div className="flex gap-4 mt-2">
              {article?.status === 'pending' && canPublish && (
                <button
                  onClick={handleReject}
                  disabled={saving || rejecting}
                  className="flex-1 py-3.5 bg-destructive text-destructive-foreground font-bold rounded-xl hover:opacity-90 transition-all shadow-md shadow-destructive/20"
                >
                  {rejecting ? "Rejecting..." : "Reject Draft"}
                </button>
              )}
              <button
                onClick={handleSave}
                disabled={saving || rejecting}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 bg-primary text-primary-foreground font-bold rounded-xl hover:opacity-90 hover:scale-[1.01] transition-all disabled:opacity-50 disabled:scale-100 shadow-md shadow-primary/20"
              >
                <Save className="w-5 h-5" />
                {saving ? "Saving..." : (article?.status === 'pending' && canPublish ? "Approve & Publish" : (article ? "Update Article" : "Create Article"))}
              </button>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default ArticleEditor;
