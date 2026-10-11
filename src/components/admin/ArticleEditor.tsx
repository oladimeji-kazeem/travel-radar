import { useState, useEffect, useRef, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { 
  ArrowLeft, 
  Save, 
  Eye, 
  Columns, 
  Edit3, 
  BookOpen, 
  Camera, 
  CheckCircle2, 
  AlertTriangle, 
  Monitor, 
  Tablet, 
  Smartphone, 
  X, 
  Image as ImageIcon,
  Send,
  Sparkles,
  Clock,
  User,
  ShieldCheck,
  Check
} from "lucide-react";
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { RadarDeskHandbook } from "./RadarDeskHandbook";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface ArticleEditorProps {
  article?: any;
  onClose: () => void;
}

type ViewMode = "edit" | "split" | "preview";
type DevicePreview = "desktop" | "tablet" | "mobile";

const SAMPLE_COVERS = [
  { name: "Boeing 777X Flight Test", url: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1600&q=80", credit: "Boeing Media" },
  { name: "Airbus A350 Wing Sunset", url: "https://images.unsplash.com/photo-1520437358207-323b43b50729?auto=format&fit=crop&w=1600&q=80", credit: "Airbus S.A.S." },
  { name: "Airport Runway Takeoff", url: "https://images.unsplash.com/photo-1517479180486-13a52c3c13ff?auto=format&fit=crop&w=1600&q=80", credit: "Travel Radar Media" },
  { name: "Modern Flight Deck", url: "https://images.unsplash.com/photo-1506015391300-4802dc74de2e?auto=format&fit=crop&w=1600&q=80", credit: "Aviation Press" }
];

const ArticleEditor = ({ article, onClose }: ArticleEditorProps) => {
  const { user, isAdmin, isContentManager, isRegionalEditor, isEditor } = useAuth();
  
  // Core article states
  const [title, setTitle] = useState(article?.title || "");
  const [slug, setSlug] = useState(article?.slug || "");
  const [excerpt, setExcerpt] = useState(article?.excerpt || "");
  const [content, setContent] = useState(article?.content || "");
  const [imageUrl, setImageUrl] = useState(article?.image_url || "");
  const [imageCredit, setImageCredit] = useState(article?.image_credit || "");
  const [imageAlt, setImageAlt] = useState(article?.image_alt || "");

  // Categories
  const [parentCategoryId, setParentCategoryId] = useState("");
  const [subcategoryId, setSubcategoryId] = useState("");

  // SEO
  const [seoTitle, setSeoTitle] = useState(article?.seo_title || "");
  const [seoDescription, setSeoDescription] = useState(article?.seo_description || "");
  const [seoKeywords, setSeoKeywords] = useState(article?.seo_keywords || "");

  // Editor UI states
  const [viewMode, setViewMode] = useState<ViewMode>("edit");
  const [devicePreview, setDevicePreview] = useState<DevicePreview>("desktop");
  const [showHandbook, setShowHandbook] = useState(false);
  const [saving, setSaving] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  
  // Image insertion modal state
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [insertImageUrl, setInsertImageUrl] = useState("");
  const [insertImageCaption, setInsertImageCaption] = useState("");
  const [insertImageCredit, setInsertImageCredit] = useState("");

  const quillRef = useRef<ReactQuill>(null);

  // An editor, regional editor, content manager, or admin has publishing capability
  const canPublish = isAdmin || isContentManager || isRegionalEditor || isEditor;

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("id, name, slug, parent_id").order("name");
      if (error) throw error;
      return data;
    },
  });

  // Map category on edit load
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

  // Auto-generate slug from title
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

  // Dynamic metrics
  const wordCount = useMemo(() => {
    const text = content.replace(/<[^>]*>/g, ' ').trim();
    if (!text) return 0;
    return text.split(/\s+/).filter(Boolean).length;
  }, [content]);

  const readingTime = Math.max(1, Math.ceil(wordCount / 200));

  // In-article web image insertion
  const handleInsertBodyImage = () => {
    if (!insertImageUrl.trim()) {
      toast.error("Please enter a valid image URL");
      return;
    }

    const quill = quillRef.current?.getEditor();
    if (quill) {
      const range = quill.getSelection(true) || { index: quill.getLength(), length: 0 };
      
      const captionText = insertImageCaption.trim() 
        ? `${insertImageCaption.trim()}${insertImageCredit.trim() ? ` • Photo: ${insertImageCredit.trim()}` : ''}`
        : (insertImageCredit.trim() ? `Photo: ${insertImageCredit.trim()}` : '');

      let html = `<p><img src="${insertImageUrl.trim()}" alt="${insertImageCaption.trim() || 'Aviation image'}" style="width: 100%; border-radius: 12px; margin: 16px 0;" /></p>`;
      if (captionText) {
        html += `<p style="text-align: center; font-size: 0.8rem; color: #64748b; font-style: italic; margin-top: -8px; margin-bottom: 20px;">${captionText}</p>`;
      }
      html += `<p><br/></p>`;

      quill.clipboard.dangerouslyPasteHTML(range.index, html);
      quill.setSelection(range.index + 2, 0);
      toast.success("Image embedded into article body!");
    }

    setInsertImageUrl("");
    setInsertImageCaption("");
    setInsertImageCredit("");
    setImageModalOpen(false);
  };

  // Quill Toolbar Config
  const modules = useMemo(() => ({
    toolbar: {
      container: [
        [{ 'header': [1, 2, 3, false] }],
        ['bold', 'italic', 'underline', 'strike', 'blockquote'],
        [{ 'list': 'ordered'}, { 'list': 'bullet' }],
        ['link', 'image'],
        ['clean']
      ],
      handlers: {
        image: () => setImageModalOpen(true)
      }
    }
  }), []);

  const formats = [
    'header',
    'bold', 'italic', 'underline', 'strike', 'blockquote',
    'list', 'bullet',
    'link', 'image'
  ];

  // Save logic with flexible workflow
  const handleSaveAction = async (targetStatus: 'draft' | 'pending' | 'published') => {
    if (!title.trim() || !slug.trim()) {
      toast.error("Title and slug are required");
      return;
    }
    
    const finalCategory = subcategoryId || parentCategoryId;
    if (!finalCategory) {
      toast.error("Please select a category for the article");
      return;
    }

    setSaving(true);
    try {
      const isLive = targetStatus === 'published';
      const articleData = {
        title,
        slug,
        excerpt: excerpt || null,
        content: content || null,
        image_url: imageUrl || null,
        image_credit: imageCredit || null,
        image_alt: imageAlt || null,
        category_id: finalCategory,
        author_id: article?.author_id || user?.id,
        author_name: article?.author_name || user?.user_metadata?.full_name || user?.email,
        is_published: isLive,
        status: targetStatus,
        published_at: isLive ? (article?.published_at || new Date().toISOString()) : null,
        seo_title: seoTitle || null,
        seo_description: seoDescription || null,
        seo_keywords: seoKeywords || null,
      };

      if (article?.id) {
        const { error } = await supabase.from("articles").update(articleData).eq("id", article.id);
        if (error) throw error;
        toast.success(
          targetStatus === 'published' 
            ? "Article published live!" 
            : targetStatus === 'pending' 
            ? "Article submitted for editorial review!" 
            : "Draft saved successfully!"
        );
      } else {
        const { error } = await supabase.from("articles").insert(articleData);
        if (error) throw error;
        toast.success(
          targetStatus === 'published' 
            ? "Article published live!" 
            : targetStatus === 'pending' 
            ? "Article submitted for editorial review!" 
            : "Draft created successfully!"
        );
      }
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Failed to save article");
    } finally {
      setSaving(false);
    }
  };

  const handleReject = async () => {
    if (!article?.id) return;
    setRejecting(true);
    try {
      const { error } = await supabase
        .from("articles")
        .update({ status: 'rejected', is_published: false, published_at: null })
        .eq("id", article.id);
      
      if (error) throw error;
      toast.success("Draft returned to author with revision request.");
      onClose();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setRejecting(false);
    }
  };

  // Find category labels for preview
  const activeParentCat = categories?.find(c => c.id === parentCategoryId);
  const activeSubcat = categories?.find(c => c.id === subcategoryId);
  const hasSubcategories = categories?.some(c => c.parent_id === parentCategoryId);

  // Renders live article preview identically to ArticlePage
  const renderLivePreview = () => (
    <div className="bg-card rounded-2xl border border-border p-6 md:p-10 shadow-sm space-y-6">
      {/* Category Badges */}
      <div className="flex flex-wrap items-center gap-2">
        <Badge className="bg-[#20a6eb] text-white hover:bg-[#20a6eb] font-semibold text-xs px-3 py-1">
          {activeParentCat?.name || "Aviation"}
        </Badge>
        {activeSubcat && (
          <Badge variant="outline" className="text-xs border-[#20a6eb]/40 text-[#20a6eb]">
            {activeSubcat.name}
          </Badge>
        )}
        <span className="text-xs text-muted-foreground flex items-center gap-1 ml-auto">
          <Clock className="w-3.5 h-3.5" /> {readingTime} min read
        </span>
      </div>

      {/* Title */}
      <h1 className="font-heading font-extrabold text-2xl md:text-4xl text-foreground leading-tight">
        {title || "Untitled Article Headline"}
      </h1>

      {/* Author Byline */}
      <div className="flex items-center gap-3 py-3 border-y border-border">
        <div className="w-9 h-9 rounded-full bg-[#20a6eb]/10 border border-[#20a6eb]/30 flex items-center justify-center text-[#20a6eb]">
          <User className="w-4 h-4" />
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">
            {article?.author_name || user?.user_metadata?.full_name || user?.email || "Travel Radar Editorial"}
          </p>
          <p className="text-xs text-muted-foreground">
            {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} • RadarDesk Verified
          </p>
        </div>
      </div>

      {/* Cover Image Banner */}
      {imageUrl && (
        <div className="space-y-2">
          <div className="relative rounded-2xl overflow-hidden border border-border shadow-sm max-h-[460px]">
            <img 
              src={imageUrl} 
              alt={imageAlt || title || "Cover Image"} 
              className="w-full h-full object-cover" 
            />
          </div>
          {imageCredit && (
            <p className="text-xs text-muted-foreground italic text-center">
              Photo: {imageCredit}
            </p>
          )}
        </div>
      )}

      {/* Excerpt / Lead */}
      {excerpt && (
        <p className="text-base md:text-lg text-muted-foreground leading-relaxed font-medium italic border-l-4 border-[#20a6eb] pl-4 py-1">
          {excerpt}
        </p>
      )}

      {/* Body Content with Prose Styling */}
      {content ? (
        <div 
          className="prose prose-lg max-w-none text-foreground leading-relaxed [&_img]:rounded-xl [&_img]:my-6 [&_img]:w-full [&_figure]:my-6 [&_figcaption]:text-xs [&_figcaption]:text-muted-foreground [&_figcaption]:mt-2 [&_figcaption]:text-center [&_figcaption]:italic [&_blockquote]:border-l-4 [&_blockquote]:border-[#20a6eb] [&_blockquote]:pl-4 [&_blockquote]:py-1 [&_blockquote]:italic [&_blockquote]:text-muted-foreground [&_blockquote]:my-6 [&_h1]:font-heading [&_h1]:font-bold [&_h1]:text-3xl [&_h1]:mt-8 [&_h1]:mb-4 [&_h2]:font-heading [&_h2]:font-bold [&_h2]:text-2xl [&_h2]:mt-8 [&_h2]:mb-4 [&_h3]:font-heading [&_h3]:font-semibold [&_h3]:text-xl [&_h3]:mt-6 [&_h3]:mb-3 [&_p]:mb-4 [&_p]:text-base [&_p]:leading-relaxed [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_a]:text-[#20a6eb] [&_a]:underline"
          dangerouslySetInnerHTML={{ __html: content }}
        />
      ) : (
        <p className="text-sm text-muted-foreground italic py-8 text-center bg-muted/20 rounded-xl border border-dashed border-border">
          Start typing in the editor to see your live story appear here...
        </p>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Top Navigation & Status Bar */}
      <header className="sticky top-0 z-40 bg-card/90 backdrop-blur-xl border-b border-border px-4 py-3">
        <div className="container max-w-7xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-muted text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            <div className="hidden sm:flex items-center gap-2">
              <span className="font-heading font-extrabold text-sm text-foreground">RadarDesk</span>
              <span className="text-muted-foreground">/</span>
              <span className="text-xs text-muted-foreground truncate max-w-[200px]">
                {title || "New Story"}
              </span>
            </div>
            <Badge variant="outline" className="text-[11px] font-semibold border-border">
              {wordCount} words • {readingTime} min
            </Badge>
          </div>

          {/* View Mode Switcher */}
          <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-xl border border-border">
            <button
              onClick={() => setViewMode("edit")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === "edit"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Canvas</span>
            </button>
            <button
              onClick={() => setViewMode("split")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === "split"
                  ? "bg-background text-[#20a6eb] shadow-sm font-bold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Columns className="w-3.5 h-3.5" />
              <span>Split Canvas</span>
            </button>
            <button
              onClick={() => setViewMode("preview")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === "preview"
                  ? "bg-background text-[#20a6eb] shadow-sm font-bold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Full Preview</span>
            </button>
          </div>

          {/* Actions & Handbook Toggle */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowHandbook(!showHandbook)}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all ${
                showHandbook
                  ? "bg-[#20a6eb]/15 border-[#20a6eb] text-[#20a6eb]"
                  : "bg-muted/60 border-border text-muted-foreground hover:text-foreground"
              }`}
              title="Toggle Editorial Handbook & AP Style"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden md:inline">RadarDesk AP Style</span>
            </button>

            {/* Reject Button for Reviewers */}
            {article?.status === 'pending' && canPublish && (
              <button
                onClick={handleReject}
                disabled={saving || rejecting}
                className="px-3 py-1.5 bg-destructive/10 text-destructive text-xs font-bold rounded-lg hover:bg-destructive/20 transition-colors"
              >
                {rejecting ? "Returning..." : "Return to Writer"}
              </button>
            )}

            {/* Save as Draft */}
            <button
              onClick={() => handleSaveAction('draft')}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-muted text-foreground text-xs font-semibold rounded-lg hover:bg-muted/80 transition-colors disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Draft</span>
            </button>

            {/* Submit for Review (Authors & Editors) */}
            <button
              onClick={() => handleSaveAction('pending')}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#20a6eb]/10 text-[#20a6eb] hover:bg-[#20a6eb]/20 text-xs font-bold rounded-lg transition-colors disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Submit for Review</span>
            </button>

            {/* Publish Immediately (if Authorized) */}
            {canPublish && (
              <button
                onClick={() => handleSaveAction('published')}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#20a6eb] text-white text-xs font-bold rounded-lg hover:bg-[#20a6eb]/90 transition-all shadow-sm shadow-[#20a6eb]/25 disabled:opacity-50"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Publish Live</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Main Editor / Preview Canvas */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="container max-w-7xl">
            {/* FULL PREVIEW MODE */}
            {viewMode === "preview" && (
              <div className="max-w-4xl mx-auto space-y-6">
                <div className="flex items-center justify-between bg-card p-3 rounded-xl border border-border">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                    <Eye className="w-4 h-4 text-[#20a6eb]" />
                    Reader Experience Simulator
                  </span>
                  <div className="flex items-center gap-1 bg-muted p-1 rounded-lg">
                    <button
                      onClick={() => setDevicePreview("desktop")}
                      className={`p-1.5 rounded text-xs transition-colors ${devicePreview === "desktop" ? "bg-background text-[#20a6eb] shadow-sm" : "text-muted-foreground"}`}
                      title="Desktop view"
                    >
                      <Monitor className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDevicePreview("tablet")}
                      className={`p-1.5 rounded text-xs transition-colors ${devicePreview === "tablet" ? "bg-background text-[#20a6eb] shadow-sm" : "text-muted-foreground"}`}
                      title="Tablet view (768px)"
                    >
                      <Tablet className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDevicePreview("mobile")}
                      className={`p-1.5 rounded text-xs transition-colors ${devicePreview === "mobile" ? "bg-background text-[#20a6eb] shadow-sm" : "text-muted-foreground"}`}
                      title="Mobile view (375px)"
                    >
                      <Smartphone className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className={`mx-auto transition-all ${
                  devicePreview === "mobile" ? "max-w-[390px] border-4 border-border rounded-3xl p-2 bg-background shadow-2xl" :
                  devicePreview === "tablet" ? "max-w-[768px] border-2 border-border rounded-2xl p-2 bg-background shadow-xl" :
                  "max-w-4xl"
                }`}>
                  {renderLivePreview()}
                </div>
              </div>
            )}

            {/* SPLIT CANVAS MODE */}
            {viewMode === "split" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full items-start">
                {/* Left Side: Writing Canvas */}
                <div className="space-y-6 bg-card border border-border rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center justify-between pb-3 border-b border-border">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#20a6eb] flex items-center gap-1.5">
                      <Edit3 className="w-4 h-4" /> Writing Canvas
                    </span>
                    <button
                      onClick={() => setImageModalOpen(true)}
                      className="text-xs font-semibold px-2.5 py-1 rounded bg-[#20a6eb]/10 text-[#20a6eb] hover:bg-[#20a6eb]/20 transition-colors flex items-center gap-1"
                    >
                      <Camera className="w-3.5 h-3.5" /> Insert Web Image
                    </button>
                  </div>

                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1 block">Article Title</label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Catchy, verified aviation headline..."
                      className="w-full text-lg md:text-xl font-heading font-bold px-3.5 py-2.5 bg-muted/40 border border-border rounded-xl outline-none focus:ring-2 focus:ring-[#20a6eb]/30 text-foreground"
                    />
                  </div>

                  {/* Rich Text Editor */}
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1 block">Story Body</label>
                    <div className="bg-background rounded-xl overflow-hidden border border-border focus-within:border-[#20a6eb] transition-all">
                      <ReactQuill
                        ref={quillRef}
                        theme="snow"
                        value={content}
                        onChange={setContent}
                        modules={modules}
                        formats={formats}
                        className="h-[480px] flex flex-col [&_.ql-toolbar]:border-none [&_.ql-toolbar]:bg-muted/40 [&_.ql-container]:border-none [&_.ql-editor]:min-h-[420px] [&_.ql-editor]:text-base [&_.ql-editor]:leading-relaxed"
                        placeholder="Write your story here with rich formatting..."
                      />
                    </div>
                  </div>
                </div>

                {/* Right Side: Live Synchronized Preview */}
                <div className="sticky top-20">
                  <div className="flex items-center justify-between pb-2 mb-4 border-b border-border">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Eye className="w-4 h-4 text-[#20a6eb]" /> Live Synchronized Article
                    </span>
                    <span className="text-xs text-muted-foreground">Updates as you type</span>
                  </div>
                  {renderLivePreview()}
                </div>
              </div>
            )}

            {/* FULL EDIT CANVAS MODE */}
            {viewMode === "edit" && (
              <div className="max-w-4xl mx-auto space-y-6">
                <div className="bg-card rounded-2xl border border-border p-6 md:p-8 shadow-sm space-y-6">
                  {/* Article Title */}
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 block">
                      Article Headline *
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Emirates Orders 65 Airbus A350-900s in $23 Billion Fleet Expansion"
                      className="w-full text-xl md:text-2xl font-heading font-extrabold px-4 py-3 bg-muted/40 border border-border rounded-xl outline-none focus:ring-2 focus:ring-[#20a6eb]/30 text-foreground placeholder:text-muted-foreground"
                    />
                  </div>

                  {/* Slug & Categories */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 block">
                        URL Slug *
                      </label>
                      <input
                        type="text"
                        value={slug}
                        onChange={(e) => setSlug(e.target.value)}
                        placeholder="article-slug"
                        className="w-full px-3.5 py-2.5 bg-muted/40 border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#20a6eb]/30 text-foreground"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 block">
                        Primary Category *
                      </label>
                      <select
                        value={parentCategoryId}
                        onChange={(e) => {
                          setParentCategoryId(e.target.value);
                          setSubcategoryId("");
                        }}
                        className="w-full px-3.5 py-2.5 bg-muted/40 border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#20a6eb]/30 text-foreground"
                      >
                        <option value="">Select Category</option>
                        {categories?.filter(c => !c.parent_id).map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 block">
                        Subcategory (Submenu)
                      </label>
                      <select
                        value={subcategoryId}
                        onChange={(e) => setSubcategoryId(e.target.value)}
                        disabled={!hasSubcategories}
                        className="w-full px-3.5 py-2.5 bg-muted/40 border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#20a6eb]/30 text-foreground disabled:opacity-40"
                      >
                        <option value="">Select Subcategory (Optional)</option>
                        {categories?.filter(c => c.parent_id === parentCategoryId).map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Featured Cover Image via URL */}
                  <div className="bg-muted/30 border border-border rounded-2xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <ImageIcon className="w-4 h-4 text-[#20a6eb]" />
                        <span className="text-sm font-bold text-foreground">Featured Cover Image (Web URL)</span>
                      </div>
                      <span className="text-xs text-muted-foreground">Direct URL parsing saves server space</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs text-muted-foreground mb-1 block font-semibold">Image URL</label>
                        <input
                          type="url"
                          value={imageUrl}
                          onChange={(e) => setImageUrl(e.target.value)}
                          placeholder="https://images.unsplash.com/... or airline press CDN"
                          className="w-full px-3.5 py-2 bg-background border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#20a6eb]/30 text-foreground"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground mb-1 block font-semibold">Photo Credit (Mandatory AP Style)</label>
                        <input
                          type="text"
                          value={imageCredit}
                          onChange={(e) => setImageCredit(e.target.value)}
                          placeholder="e.g. Airbus S.A.S. / P. Pigeyre"
                          className="w-full px-3.5 py-2 bg-background border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#20a6eb]/30 text-foreground"
                        />
                      </div>
                    </div>

                    {/* Sample Presets */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-[11px] text-muted-foreground font-semibold">Quick Presets:</span>
                      {SAMPLE_COVERS.map((preset, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setImageUrl(preset.url);
                            setImageCredit(preset.credit);
                          }}
                          className="text-[11px] px-2.5 py-1 rounded-md bg-muted hover:bg-[#20a6eb]/10 hover:text-[#20a6eb] text-muted-foreground border border-border transition-colors"
                        >
                          {preset.name}
                        </button>
                      ))}
                      {imageUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setImageUrl("");
                            setImageCredit("");
                          }}
                          className="text-[11px] px-2 py-1 text-destructive hover:underline ml-auto"
                        >
                          Clear Image
                        </button>
                      )}
                    </div>

                    {/* Live Thumbnail Preview */}
                    {imageUrl && (
                      <div className="relative rounded-xl overflow-hidden border border-border group max-h-56 mt-2">
                        <img 
                          src={imageUrl} 
                          alt="Cover preview" 
                          className="w-full h-full object-cover" 
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                            toast.error("Failed to load image from URL. Please check the link.");
                          }}
                        />
                        <div className="absolute bottom-2 left-2 bg-black/70 backdrop-blur text-white text-[10px] px-2 py-1 rounded">
                          Credit: {imageCredit || "Pending Attribution"}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Excerpt / Lead Paragraph */}
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 block">
                      Lead Summary / Excerpt
                    </label>
                    <textarea
                      value={excerpt}
                      onChange={(e) => setExcerpt(e.target.value)}
                      rows={3}
                      placeholder="One to two concise sentences summarizing the crux of the story for cards and search snippets..."
                      className="w-full px-4 py-3 bg-muted/40 border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#20a6eb]/30 text-foreground resize-y placeholder:text-muted-foreground"
                    />
                  </div>

                  {/* Rich WYSIWYG Story Editor */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Full Story Content *
                      </label>
                      <button
                        type="button"
                        onClick={() => setImageModalOpen(true)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#20a6eb] hover:underline"
                      >
                        <Camera className="w-3.5 h-3.5" /> Insert Image by Web URL
                      </button>
                    </div>

                    <div className="bg-background rounded-2xl overflow-hidden border border-border focus-within:border-[#20a6eb] focus-within:ring-2 focus-within:ring-[#20a6eb]/20 transition-all shadow-sm">
                      <ReactQuill
                        ref={quillRef}
                        theme="snow"
                        value={content}
                        onChange={setContent}
                        modules={modules}
                        formats={formats}
                        className="h-[460px] flex flex-col [&_.ql-toolbar]:border-none [&_.ql-toolbar]:bg-muted/40 [&_.ql-container]:border-none [&_.ql-editor]:min-h-[400px] [&_.ql-editor]:text-base [&_.ql-editor]:leading-relaxed"
                        placeholder="Write your article here..."
                      />
                    </div>
                  </div>

                  {/* SEO & Meta Tag Settings */}
                  <div className="border-t border-border pt-6 mt-4">
                    <h3 className="font-heading font-bold text-base text-foreground mb-4 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#20a6eb]" />
                      Search Engine Optimization (SEO)
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <label className="text-xs text-muted-foreground font-semibold mb-1 block">Meta Title</label>
                        <input
                          type="text"
                          value={seoTitle}
                          onChange={(e) => setSeoTitle(e.target.value)}
                          placeholder="Custom headline for Google..."
                          className="w-full px-3.5 py-2 bg-muted/40 border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#20a6eb]/30 text-foreground"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground font-semibold mb-1 block">Keywords (comma-separated)</label>
                        <input
                          type="text"
                          value={seoKeywords}
                          onChange={(e) => setSeoKeywords(e.target.value)}
                          placeholder="aviation, boeing, airline fleet, lhr..."
                          className="w-full px-3.5 py-2 bg-muted/40 border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#20a6eb]/30 text-foreground"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground font-semibold mb-1 block">Meta Description</label>
                      <textarea
                        value={seoDescription}
                        onChange={(e) => setSeoDescription(e.target.value)}
                        rows={2}
                        placeholder="Max 160 characters describing the story..."
                        className="w-full px-3.5 py-2 bg-muted/40 border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#20a6eb]/30 text-foreground"
                      />
                    </div>
                  </div>

                  {/* Bottom Action Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border">
                    <div className="text-xs text-muted-foreground">
                      Status: <strong className="text-foreground uppercase">{article?.status || "New Draft"}</strong>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleSaveAction('draft')}
                        disabled={saving}
                        className="px-4 py-2 bg-muted hover:bg-muted/80 text-foreground text-xs font-semibold rounded-xl transition-colors"
                      >
                        Save Draft
                      </button>
                      <button
                        onClick={() => handleSaveAction('pending')}
                        disabled={saving}
                        className="px-4 py-2 bg-[#20a6eb]/10 hover:bg-[#20a6eb]/20 text-[#20a6eb] text-xs font-bold rounded-xl transition-colors"
                      >
                        Submit for Editorial Review
                      </button>
                      {canPublish && (
                        <button
                          onClick={() => handleSaveAction('published')}
                          disabled={saving}
                          className="px-5 py-2 bg-[#20a6eb] hover:bg-[#20a6eb]/90 text-white text-xs font-bold rounded-xl transition-all shadow-sm shadow-[#20a6eb]/25"
                        >
                          Publish Live
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Slide-out RadarDesk Handbook Drawer */}
        {showHandbook && (
          <aside className="w-96 border-l border-border bg-card/95 backdrop-blur-xl p-5 overflow-y-auto hidden lg:block shadow-2xl animate-in slide-in-from-right duration-200">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-border">
              <span className="font-heading font-bold text-sm text-foreground flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#20a6eb]" />
                RadarDesk AP Style Drawer
              </span>
              <button
                onClick={() => setShowHandbook(false)}
                className="p-1 rounded-md text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <RadarDeskHandbook compact={true} />
          </aside>
        )}
      </div>

      {/* Insert Web Image Dialog (No Direct File Upload) */}
      <Dialog open={imageModalOpen} onOpenChange={setImageModalOpen}>
        <DialogContent className="sm:max-w-md bg-card border-border">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold text-foreground">
              <Camera className="w-4 h-4 text-[#20a6eb]" />
              Insert Web Image into Article
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1 block">Image URL (Web or CDN link) *</label>
              <input
                type="url"
                value={insertImageUrl}
                onChange={(e) => setInsertImageUrl(e.target.value)}
                placeholder="https://images.unsplash.com/... or airline press CDN"
                className="w-full px-3 py-2 bg-muted/50 border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#20a6eb]/40"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1 block">Caption / Description</label>
              <input
                type="text"
                value={insertImageCaption}
                onChange={(e) => setInsertImageCaption(e.target.value)}
                placeholder="e.g. The first Boeing 777X landing at Dubai World Central"
                className="w-full px-3 py-2 bg-muted/50 border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#20a6eb]/40"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1 block">Photo Credit / Attribution</label>
              <input
                type="text"
                value={insertImageCredit}
                onChange={(e) => setInsertImageCredit(e.target.value)}
                placeholder="e.g. Boeing Media, Airbus S.A.S., Unsplash"
                className="w-full px-3 py-2 bg-muted/50 border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#20a6eb]/40"
              />
            </div>

            {insertImageUrl && (
              <div className="rounded-xl overflow-hidden border border-border max-h-40">
                <img 
                  src={insertImageUrl} 
                  alt="Preview" 
                  className="w-full h-full object-cover" 
                  onError={() => toast.error("Could not load image URL")}
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setImageModalOpen(false)}
                className="px-3.5 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleInsertBodyImage}
                className="px-4 py-1.5 text-xs font-bold bg-[#20a6eb] text-white rounded-lg hover:bg-[#20a6eb]/90 transition-colors"
              >
                Insert into Article
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ArticleEditor;
