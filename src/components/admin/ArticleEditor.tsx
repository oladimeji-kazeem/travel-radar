import { useState, useEffect, useRef, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { db } from "@/lib/db";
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
  Check,
  Pencil,
  Trash2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Maximize2,
  Sliders,
  MessageSquare,
  MessageSquarePlus,
  Quote,
  Globe,
  RefreshCw,
  ExternalLink
} from "lucide-react";
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { RadarDeskHandbook } from "./RadarDeskHandbook";
import { EditorialCommentsSidebar, EndOfDraftEditorialFeedback } from "./EditorialComments";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { sendArticleStatusNotification } from "@/services/notifications";

interface ArticleEditorProps {
  article?: any;
  onClose: () => void;
}

type ViewMode = "edit" | "split" | "preview";
type DevicePreview = "desktop" | "tablet" | "mobile";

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

  // SEO (4 dedicated Yoast keyphrase boxes: #1 Focus Keyphrase, #2-#4 Related Keyphrases)
  const [seoTitle, setSeoTitle] = useState(article?.seo_title || "");
  const [seoDescription, setSeoDescription] = useState(article?.seo_description || "");
  const [seoKeyphrases, setSeoKeyphrases] = useState<string[]>(() => {
    const initial = (article?.seo_keywords || "")
      .split(",")
      .map((k: string) => k.trim())
      .filter(Boolean)
      .slice(0, 4);
    return [initial[0] || "", initial[1] || "", initial[2] || "", initial[3] || ""];
  });
  const seoKeywords = seoKeyphrases
    .map((k) => k.replace(/,/g, "").trim())
    .filter(Boolean)
    .join(", ");
  const handleKeyphraseChange = (index: number, value: string) => {
    const cleaned = value.replace(/,/g, "");
    setSeoKeyphrases((prev) => {
      const next = [...prev];
      next[index] = cleaned;
      return next;
    });
  };

  // Editor UI states
  const [viewMode, setViewMode] = useState<ViewMode>("edit");
  const [devicePreview, setDevicePreview] = useState<DevicePreview>("desktop");
  const [showHandbook, setShowHandbook] = useState(false);
  const [saving, setSaving] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [syncingWp, setSyncingWp] = useState(false);
  const [liveWpUrl, setLiveWpUrl] = useState<string | null>(article?.wp_post_url || null);
  const [liveWpId, setLiveWpId] = useState<number | null>(article?.wp_post_id || null);
  const [rejectionModalOpen, setRejectionModalOpen] = useState(false);
  const [rejectionNotes, setRejectionNotes] = useState("");
  
  // Editorial comments state
  const [showCommentsSidebar, setShowCommentsSidebar] = useState(false);
  const [openCommentsCount, setOpenCommentsCount] = useState(0);
  const [floatingCommentSelection, setFloatingCommentSelection] = useState<{
    text: string;
    range: { index: number; length: number };
    top: number;
    left: number;
  } | null>(null);
  const [isFloatingComposerOpen, setIsFloatingComposerOpen] = useState(false);
  const isFloatingComposerOpenRef = useRef(false);
  const [floatingCommentText, setFloatingCommentText] = useState("");
  const [floatingCommentCategory, setFloatingCommentCategory] = useState("feedback");
  const [submittingFloatingComment, setSubmittingFloatingComment] = useState(false);
  
  // Image insertion modal state
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [insertImageUrl, setInsertImageUrl] = useState("");
  const [insertImageCaption, setInsertImageCaption] = useState("");
  const [insertImageCredit, setInsertImageCredit] = useState("");
  const [isResolvingCoverUnsplash, setIsResolvingCoverUnsplash] = useState(false);
  const [isResolvingInsertUnsplash, setIsResolvingInsertUnsplash] = useState(false);

  const handleImageUrlChange = async (val: string) => {
    const trimmed = val.trim();
    setImageUrl(trimmed);

    if (trimmed.includes("unsplash.com/photos/")) {
      setIsResolvingCoverUnsplash(true);
      try {
        const res = await fetch(`https://unsplash.com/oembed?url=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          const data = await res.json();
          if (data?.url) {
            setImageUrl(data.url);
            if (data.author_name && !imageCredit) {
              setImageCredit(`${data.author_name} / Unsplash`);
            }
            toast.success("Resolved Unsplash page link to direct image URL!");
            return;
          }
        }
      } catch (err) {
        console.warn("Could not auto-resolve Unsplash link via oEmbed", err);
      } finally {
        setIsResolvingCoverUnsplash(false);
      }
    }
  };

  const handleInsertImageUrlChange = async (val: string) => {
    const trimmed = val.trim();
    setInsertImageUrl(trimmed);

    if (trimmed.includes("unsplash.com/photos/")) {
      setIsResolvingInsertUnsplash(true);
      try {
        const res = await fetch(`https://unsplash.com/oembed?url=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          const data = await res.json();
          if (data?.url) {
            setInsertImageUrl(data.url);
            if (data.author_name && !insertImageCredit) {
              setInsertImageCredit(`${data.author_name} / Unsplash`);
            }
            toast.success("Resolved Unsplash page link to direct image URL!");
            return;
          }
        }
      } catch (err) {
        console.warn("Could not auto-resolve Unsplash link via oEmbed", err);
      } finally {
        setIsResolvingInsertUnsplash(false);
      }
    }
  };

  // -------------------------------------------------------------
  // In-Editor Image Hover & Interactive Edit States
  // -------------------------------------------------------------
  const [hoveredImage, setHoveredImage] = useState<{
    el: HTMLImageElement;
    top: number;
    left: number;
    width: number;
    height: number;
  } | null>(null);
  const [isHoveringToolbar, setIsHoveringToolbar] = useState(false);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Edit Image Modal Form State
  const [editImageModalOpen, setEditImageModalOpen] = useState(false);
  const [targetImageEl, setTargetImageEl] = useState<HTMLImageElement | null>(null);
  const [modalImageUrl, setModalImageUrl] = useState("");
  const [modalImageCaption, setModalImageCaption] = useState("");
  const [modalImageCredit, setModalImageCredit] = useState("");
  const [modalImageAlt, setModalImageAlt] = useState("");
  const [modalImageWidth, setModalImageWidth] = useState("100%");
  const [modalImageAlign, setModalImageAlign] = useState<"center" | "left" | "right">("center");
  const [modalImageRounded, setModalImageRounded] = useState("12px");
  const [isResolvingEditUnsplash, setIsResolvingEditUnsplash] = useState(false);

  const handleModalImageUrlChange = async (val: string) => {
    const trimmed = val.trim();
    setModalImageUrl(trimmed);

    if (trimmed.includes("unsplash.com/photos/")) {
      setIsResolvingEditUnsplash(true);
      try {
        const res = await fetch(`https://unsplash.com/oembed?url=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          const data = await res.json();
          if (data?.url) {
            setModalImageUrl(data.url);
            if (data.author_name && !modalImageCredit) {
              setModalImageCredit(`${data.author_name} / Unsplash`);
            }
            toast.success("Resolved Unsplash link to direct image URL!");
            return;
          }
        }
      } catch (err) {
        console.warn("Could not auto-resolve Unsplash link", err);
      } finally {
        setIsResolvingEditUnsplash(false);
      }
    }
  };

  const updateHoveredImagePos = (img: HTMLImageElement, container: HTMLElement) => {
    const containerRect = container.getBoundingClientRect();
    const imgRect = img.getBoundingClientRect();
    setHoveredImage({
      el: img,
      top: imgRect.top - containerRect.top + container.scrollTop,
      left: imgRect.left - containerRect.left + container.scrollLeft,
      width: imgRect.width,
      height: imgRect.height,
    });
  };

  const handleEditorMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target && target.tagName === "IMG") {
      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
      const img = target as HTMLImageElement;
      img.classList.add("tr-img-active");
      updateHoveredImagePos(img, e.currentTarget);
    } else if (!isHoveringToolbar && hoveredImage) {
      if (!hoverTimeoutRef.current) {
        hoverTimeoutRef.current = setTimeout(() => {
          if (!isHoveringToolbar) {
            hoveredImage.el?.classList.remove("tr-img-active");
            setHoveredImage(null);
          }
          hoverTimeoutRef.current = null;
        }, 300);
      }
    }
  };

  const handleEditorClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target && target.tagName === "IMG") {
      e.preventDefault();
      openImageEditorModal(target as HTMLImageElement);
    }
  };

  const openImageEditorModal = (img: HTMLImageElement) => {
    setTargetImageEl(img);
    setModalImageUrl(img.src || "");
    setModalImageAlt(img.alt || "");
    
    // Width
    const w = img.style.width || "100%";
    setModalImageWidth(w);

    // Alignment
    if (img.style.float === "left") {
      setModalImageAlign("left");
    } else if (img.style.float === "right") {
      setModalImageAlign("right");
    } else {
      setModalImageAlign("center");
    }

    // Border radius
    setModalImageRounded(img.style.borderRadius || "12px");

    // Caption & Credit extraction
    const parentP = img.closest("p") || img.parentElement;
    const nextEl = parentP?.nextElementSibling as HTMLElement | null;
    let cap = "";
    let cred = "";
    if (nextEl && nextEl.tagName === "P" && (
      nextEl.style.fontStyle === "italic" || 
      nextEl.textContent?.includes("Photo:") ||
      nextEl.getAttribute("data-caption") === "true"
    )) {
      const text = nextEl.textContent || "";
      if (text.includes(" • Photo: ")) {
        const parts = text.split(" • Photo: ");
        cap = parts[0].trim();
        cred = parts[1].trim();
      } else if (text.startsWith("Photo: ")) {
        cred = text.replace("Photo: ", "").trim();
      } else {
        cap = text.trim();
      }
    }
    setModalImageCaption(cap);
    setModalImageCredit(cred);

    setEditImageModalOpen(true);
  };

  const handleQuickWidth = (width: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!hoveredImage?.el) return;
    const img = hoveredImage.el;
    img.style.width = width;
    img.style.maxWidth = "100%";
    img.style.height = "auto";
    const quill = quillRef.current?.getEditor();
    if (quill) setContent(quill.root.innerHTML);
    toast.success(`Image resized to ${width}`);
  };

  const handleQuickAlign = (align: "left" | "center" | "right", e: React.MouseEvent) => {
    e.stopPropagation();
    if (!hoveredImage?.el) return;
    const img = hoveredImage.el;
    if (align === "left") {
      img.style.float = "left";
      img.style.margin = "8px 16px 12px 0";
      img.style.display = "inline-block";
    } else if (align === "right") {
      img.style.float = "right";
      img.style.margin = "8px 0 12px 16px";
      img.style.display = "inline-block";
    } else {
      img.style.float = "none";
      img.style.margin = "16px auto";
      img.style.display = "block";
    }
    const quill = quillRef.current?.getEditor();
    if (quill) setContent(quill.root.innerHTML);
    toast.success(`Image aligned ${align}`);
  };

  const handleDeleteImage = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const img = targetImageEl || hoveredImage?.el;
    if (!img) return;
    const parentP = img.closest("p") || img.parentElement;
    const nextEl = parentP?.nextElementSibling as HTMLElement | null;
    const isExistingCaption = nextEl && nextEl.tagName === "P" && (
      nextEl.style.fontStyle === "italic" || 
      nextEl.textContent?.includes("Photo:") || 
      nextEl.getAttribute("data-caption") === "true"
    );
    if (isExistingCaption && nextEl) nextEl.remove();
    img.remove();
    if (parentP && parentP.children.length === 0 && !parentP.textContent?.trim()) {
      parentP.remove();
    }
    const quill = quillRef.current?.getEditor();
    if (quill) setContent(quill.root.innerHTML);
    setHoveredImage(null);
    setTargetImageEl(null);
    setEditImageModalOpen(false);
    toast.success("Image removed from story");
  };

  const handleSaveModalImage = () => {
    const img = targetImageEl;
    if (!img) return;

    if (!modalImageUrl.trim()) {
      toast.error("Please enter a valid image URL");
      return;
    }

    img.src = modalImageUrl.trim();
    img.alt = modalImageAlt.trim() || modalImageCaption.trim() || "Article image";
    img.style.width = modalImageWidth;
    img.style.maxWidth = "100%";
    img.style.height = "auto";
    img.style.borderRadius = modalImageRounded;

    if (modalImageAlign === "left") {
      img.style.float = "left";
      img.style.margin = "8px 16px 12px 0";
      img.style.display = "inline-block";
    } else if (modalImageAlign === "right") {
      img.style.float = "right";
      img.style.margin = "8px 0 12px 16px";
      img.style.display = "inline-block";
    } else {
      img.style.float = "none";
      img.style.margin = "16px auto";
      img.style.display = "block";
    }

    // Caption & Credit handling
    const parentP = img.closest("p") || img.parentElement;
    const nextEl = parentP?.nextElementSibling as HTMLElement | null;
    const isExistingCaption = nextEl && nextEl.tagName === "P" && (
      nextEl.style.fontStyle === "italic" || 
      nextEl.textContent?.includes("Photo:") || 
      nextEl.getAttribute("data-caption") === "true"
    );

    const captionParts = [];
    if (modalImageCaption.trim()) captionParts.push(modalImageCaption.trim());
    if (modalImageCredit.trim()) captionParts.push(`Photo: ${modalImageCredit.trim()}`);
    const fullCaption = captionParts.join(" • ");

    if (fullCaption) {
      if (isExistingCaption && nextEl) {
        nextEl.textContent = fullCaption;
        nextEl.setAttribute("data-caption", "true");
        nextEl.style.textAlign = modalImageAlign === "center" ? "center" : modalImageAlign;
      } else if (parentP) {
        const capP = document.createElement("p");
        capP.setAttribute("data-caption", "true");
        capP.style.textAlign = modalImageAlign === "center" ? "center" : modalImageAlign;
        capP.style.fontSize = "0.8rem";
        capP.style.color = "#64748b";
        capP.style.fontStyle = "italic";
        capP.style.marginTop = "-8px";
        capP.style.marginBottom = "20px";
        capP.textContent = fullCaption;
        parentP.insertAdjacentElement("afterend", capP);
      }
    } else if (isExistingCaption && nextEl) {
      nextEl.remove();
    }

    const quill = quillRef.current?.getEditor();
    if (quill) {
      setContent(quill.root.innerHTML);
    }

    setEditImageModalOpen(false);
    setHoveredImage(null);
    setTargetImageEl(null);
    toast.success("Image updated successfully!");
  };

  const handleEditorMouseUp = (e?: React.MouseEvent) => {
    if (isFloatingComposerOpenRef.current || isFloatingComposerOpen) return;
    const target = e?.target as HTMLElement | null;
    if (target && target.closest('.floating-comment-widget')) return;

    setTimeout(() => {
      if (isFloatingComposerOpenRef.current || isFloatingComposerOpen) return;
      const quill = quillRef.current?.getEditor();
      if (!quill) return;

      const sel = quill.getSelection();
      if (sel && sel.length > 2) {
        const text = quill.getText(sel.index, sel.length).trim();
        if (text) {
          const bounds = quill.getBounds(sel.index, sel.length);
          if (bounds) {
            setFloatingCommentSelection({
              text,
              range: sel,
              top: Math.max(10, bounds.top - 46),
              left: Math.max(10, bounds.left + bounds.width / 2 - 50),
            });
            return;
          }
        }
      }
      if (!isFloatingComposerOpenRef.current && !isFloatingComposerOpen) {
        setFloatingCommentSelection(null);
      }
    }, 60);
  };

  const handleSaveFloatingComment = async () => {
    const articleId = article?.id || article?._id || "draft-current";
    if (!floatingCommentText.trim() || !floatingCommentSelection) return;
    setSubmittingFloatingComment(true);

    const commentId = `edc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const newComment = {
      id: commentId,
      article_id: articleId,
      author_id: user?.id || "editor-guest",
      author_name: user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Editor",
      author_role: isAdmin ? "Administrator" : isRegionalEditor ? "Duty Editor" : isContentManager ? "Editorial Ops" : isEditor ? "Duty Editor" : "Reporter",
      selected_text: floatingCommentSelection.text,
      content: floatingCommentText.trim(),
      category: floatingCommentCategory,
      status: "open",
      parent_id: null,
      created_at: new Date().toISOString(),
    };

    try {
      const res = await fetch("/api/editorial-comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newComment),
      });

      if (!res.ok) {
        await db.from("editorial_comments").insert(newComment);
      }

      // Highlight selected text in Quill editor (Google Docs style)
      const quill = quillRef.current?.getEditor();
      if (quill && floatingCommentSelection.range) {
        quill.formatText(floatingCommentSelection.range.index, floatingCommentSelection.range.length, 'background', '#fef08a');
        setContent(quill.root.innerHTML);
      }

      toast.success("Editorial comment added!");
      setFloatingCommentText("");
      isFloatingComposerOpenRef.current = false;
      setIsFloatingComposerOpen(false);
      setFloatingCommentSelection(null);
      setShowCommentsSidebar(true);
      setOpenCommentsCount((c) => c + 1);
    } catch (err: any) {
      toast.error("Failed to save comment");
    } finally {
      setSubmittingFloatingComment(false);
    }
  };

  const renderFloatingCommentWidget = () => {
    if (!floatingCommentSelection) return null;

    if (!isFloatingComposerOpen) {
      return (
        <div
          style={{ top: `${floatingCommentSelection.top}px`, left: `${floatingCommentSelection.left}px` }}
          className="absolute z-30 transition-all animate-in fade-in zoom-in-95 duration-150 floating-comment-widget"
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onMouseUp={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onMouseUp={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              isFloatingComposerOpenRef.current = true;
              setIsFloatingComposerOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#20a6eb] hover:bg-[#20a6eb]/90 text-white text-xs font-bold rounded-full shadow-lg shadow-[#20a6eb]/30 hover:scale-105 transition-all cursor-pointer"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            <span>Comment</span>
          </button>
        </div>
      );
    }

    return (
      <div
        style={{ top: `${floatingCommentSelection.top}px`, left: `${Math.min(floatingCommentSelection.left, 420)}px` }}
        className="absolute z-30 w-80 bg-card border border-border rounded-2xl shadow-2xl p-3.5 space-y-2.5 animate-in fade-in duration-150 text-foreground floating-comment-widget"
        onMouseDown={(e) => e.stopPropagation()}
        onMouseUp={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
            <Quote className="w-3 h-3 text-[#20a6eb]" /> Selected Text
          </span>
          <button
            type="button"
            onClick={() => {
              isFloatingComposerOpenRef.current = false;
              setIsFloatingComposerOpen(false);
              setFloatingCommentSelection(null);
            }}
            className="p-1 text-muted-foreground hover:text-foreground rounded-md"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <p className="text-xs text-foreground/80 italic bg-amber-500/10 border-l-2 border-amber-500 px-2.5 py-1.5 rounded-lg line-clamp-2">
          "{floatingCommentSelection.text}"
        </p>

        <div>
          <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">
            Feedback Type
          </label>
          <select
            value={floatingCommentCategory}
            onChange={(e) => setFloatingCommentCategory(e.target.value)}
            className="w-full text-xs bg-muted/60 border border-border rounded-lg px-2.5 py-1.5 outline-none font-semibold text-foreground"
          >
            <option value="feedback">General Feedback</option>
            <option value="fact_check">Fact Check</option>
            <option value="ap_style">AP Style / Tone</option>
            <option value="attribution">Source Attribution</option>
            <option value="grammar">Grammar / Typo</option>
          </select>
        </div>

        <div>
          <textarea
            value={floatingCommentText}
            onChange={(e) => setFloatingCommentText(e.target.value)}
            placeholder="Write editorial instruction or revision note..."
            rows={2}
            autoFocus
            className="w-full p-2.5 bg-muted/40 border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#20a6eb]/30 text-foreground resize-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-1 border-t border-border">
          <button
            type="button"
            onClick={() => {
              isFloatingComposerOpenRef.current = false;
              setIsFloatingComposerOpen(false);
              setFloatingCommentSelection(null);
            }}
            className="px-3 py-1 text-xs text-muted-foreground hover:text-foreground font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSaveFloatingComment}
            disabled={submittingFloatingComment || !floatingCommentText.trim()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1 text-xs font-bold bg-[#20a6eb] hover:bg-[#20a6eb]/90 text-white rounded-lg shadow-sm disabled:opacity-50 transition-all"
          >
            <Send className="w-3 h-3" />
            <span>{submittingFloatingComment ? "Saving..." : "Add Comment"}</span>
          </button>
        </div>
      </div>
    );
  };

  const quillRef = useRef<ReactQuill>(null);

  // An editor, regional editor, content manager, or admin has publishing capability
  const canPublish = isAdmin || isContentManager || isRegionalEditor || isEditor;
  const isAlreadyPublished = article?.status === 'published' || Boolean(article?.is_published);

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await db.from("categories").select("id, name, slug, parent_id").order("name");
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

  // Dynamic metrics — strip HTML tags AND decode &nbsp;/entities so pasted Word/Google Docs text counts accurately
  const [editorTextVersion, setEditorTextVersion] = useState(0);

  const wordCount = useMemo(() => {
    const quill = quillRef.current?.getEditor?.();
    const rawText = quill
      ? quill.getText()
      : content
          .replace(/<[^>]*>/g, ' ')
          .replace(/&nbsp;|&#160;/gi, ' ')
          .replace(/&[a-z0-9#]+;/gi, ' ');
    const cleaned = rawText.replace(/\u00A0/g, ' ').trim();
    if (!cleaned) return 0;
    return cleaned.split(/\s+/).filter(Boolean).length;
  }, [content, editorTextVersion]);

  const readingTime = wordCount === 0 ? 0 : Math.max(1, Math.ceil(wordCount / 200));

  const handleQuillChange = (value: string) => {
    setContent(value);
    setEditorTextVersion((v) => v + 1);
  };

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
        html += `<p data-caption="true" style="text-align: center; font-size: 0.8rem; color: #64748b; font-style: italic; margin-top: -8px; margin-bottom: 20px;">${captionText}</p>`;
      }
      html += `<p><br/></p>`;

      quill.clipboard.dangerouslyPasteHTML(range.index, html);
      quill.setSelection(range.index + 2, 0);
      setContent(quill.root.innerHTML);
      setEditorTextVersion((v) => v + 1);
      toast.success("Image embedded into article body!");
    }

    setInsertImageUrl("");
    setInsertImageCaption("");
    setInsertImageCredit("");
    setImageModalOpen(false);
  };

  // Quill Toolbar Config with Comprehensive Newsroom Formatting Features
  const modules = useMemo(() => ({
    toolbar: {
      container: [
        [{ font: [] }, { size: ['small', false, 'large', 'huge'] }],
        [{ header: [1, 2, 3, 4, 5, 6, false] }],
        ['bold', 'italic', 'underline', 'strike'],
        [{ color: [] }, { background: [] }],
        [{ script: 'sub' }, { script: 'super' }],
        ['blockquote', 'code-block'],
        [{ list: 'ordered' }, { list: 'bullet' }, { list: 'check' }],
        [{ indent: '-1' }, { indent: '+1' }],
        [{ align: [] }, { direction: 'rtl' }],
        ['link', 'image', 'video'],
        ['clean']
      ],
      handlers: {
        image: () => setImageModalOpen(true)
      }
    },
    clipboard: {
      matchVisual: false
    }
  }), []);

  const formats = [
    'font',
    'size',
    'header',
    'bold',
    'italic',
    'underline',
    'strike',
    'color',
    'background',
    'script',
    'blockquote',
    'code-block',
    'list',
    'bullet',
    'check',
    'indent',
    'align',
    'direction',
    'link',
    'image',
    'video'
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

      let activeArticleId = article?.id;

      if (article?.id) {
        const { error } = await db.from("articles").update(articleData).eq("id", article.id);
        if (error) throw error;
        toast.success(
          targetStatus === 'published' 
            ? "Article published live!" 
            : targetStatus === 'pending' 
            ? "Article submitted for editorial review!" 
            : "Draft saved successfully!"
        );
      } else {
        const { data, error } = await db.from("articles").insert(articleData);
        if (error) throw error;
        const inserted = Array.isArray(data) ? data[0] : data;
        if (inserted?.id) {
          activeArticleId = inserted.id;
        }
        toast.success(
          targetStatus === 'published' 
            ? "Article published live!" 
            : targetStatus === 'pending' 
            ? "Article submitted for editorial review!" 
            : "Draft created successfully!"
        );
      }

      // Trigger SMTP Approval Email Notification & Live WordPress Sync
      if (isLive) {
        sendArticleStatusNotification({
          articleId: activeArticleId || article?.id,
          status: 'published',
          articleTitle: title,
          articleSlug: slug,
          authorName: article?.author_name || user?.user_metadata?.full_name || 'Writer',
          authorEmail: article?.author_email || (article?.author_id?.includes('@') ? article?.author_id : undefined),
          editorName: user?.user_metadata?.full_name || user?.email || 'RadarDesk Editorial Desk'
        });

        // Trigger WordPress Live XML-RPC Sync with full article payload
        const selectedCat = categories.find((c: any) => c.id === finalCategory);
        const catName = selectedCat?.name || "Aviation News";

        const resolvedAuthorEmail =
          article?.author_email ||
          (article?.author_id?.includes('@') ? article.author_id : undefined) ||
          (article?.author_name?.includes('@') ? article.author_name : undefined) ||
          (!article?.author_id || article?.author_id === user?.id ? user?.email : undefined);

        try {
          const wpRes = await db.wordpress.syncArticle({
            ...articleData,
            id: activeArticleId,
            author_email: resolvedAuthorEmail,
            category_name: catName,
            status: 'publish',
            wp_post_id: liveWpId || article?.wp_post_id
          });

          if (wpRes.success) {
            toast.success(`Published live to WordPress (#${wpRes.wp_post_id}) at travelradar.aero!`);
            if (wpRes.wp_post_url) setLiveWpUrl(wpRes.wp_post_url);
            if (wpRes.wp_post_id) {
              setLiveWpId(wpRes.wp_post_id);
              if (activeArticleId) {
                await db.from("articles").update({
                  wp_post_id: wpRes.wp_post_id,
                  wp_post_url: wpRes.wp_post_url
                }).eq("id", activeArticleId);
              }
            }
          } else {
            toast.error(`WordPress sync notice: ${wpRes.error || "Check WordPress credentials"}`);
          }
        } catch (wpErr: any) {
          console.warn("WordPress sync error:", wpErr);
        }
      }

      onClose();
    } catch (err: any) {
      toast.error(err.message || "Failed to save article");
    } finally {
      setSaving(false);
    }
  };

  const handleManualWpSync = async () => {
    const finalCat = subcategoryId || parentCategoryId;
    const selectedCat = categories.find((c: any) => c.id === finalCat);
    const catName = selectedCat?.name || "Aviation News";
    const targetId = article?.id || undefined;

    setSyncingWp(true);
    try {
      const resolvedAuthorEmail =
        article?.author_email ||
        (article?.author_id?.includes('@') ? article.author_id : undefined) ||
        (article?.author_name?.includes('@') ? article.author_name : undefined) ||
        (!article?.author_id || article?.author_id === user?.id ? user?.email : undefined);

      const res = await db.wordpress.syncArticle({
        id: targetId,
        title,
        slug,
        excerpt: excerpt || null,
        content: content || null,
        image_url: imageUrl || null,
        image_credit: imageCredit || null,
        image_alt: imageAlt || null,
        category_id: finalCat,
        category_name: catName,
        author_id: article?.author_id || user?.id,
        author_name: article?.author_name || user?.user_metadata?.full_name || user?.email,
        author_email: resolvedAuthorEmail,
        seo_title: seoTitle || null,
        seo_description: seoDescription || null,
        seo_keywords: seoKeywords || null,
        wp_post_id: liveWpId || article?.wp_post_id || undefined,
        status: 'publish'
      });

      if (res.success) {
        toast.success(`Synced to WordPress post #${res.wp_post_id} on travelradar.aero!`);
        if (res.wp_post_url) setLiveWpUrl(res.wp_post_url);
        if (res.wp_post_id) {
          setLiveWpId(res.wp_post_id);
          if (article?.id) {
            await db.from("articles").update({
              wp_post_id: res.wp_post_id,
              wp_post_url: res.wp_post_url
            }).eq("id", article.id);
          }
        }
      } else {
        toast.error(`WordPress sync failed: ${res.error || "Please check connection"}`);
      }
    } catch (err: any) {
      toast.error("WordPress sync error: " + err.message);
    } finally {
      setSyncingWp(false);
    }
  };

  const handleRejectClick = () => {
    if (!article?.id) return;
    setRejectionModalOpen(true);
  };

  const confirmRejection = async () => {
    if (!article?.id) return;
    setRejecting(true);
    try {
      const { error } = await db
        .from("articles")
        .update({ status: 'rejected', is_published: false, published_at: null })
        .eq("id", article.id);
      
      if (error) throw error;

      // Trigger SMTP Rejection Email Notification
      await sendArticleStatusNotification({
        articleId: article.id,
        status: 'rejected',
        rejectionReason: rejectionNotes.trim() || 'Editorial revisions requested before publication.',
        articleTitle: title,
        articleSlug: slug,
        authorName: article?.author_name || 'Writer',
        authorEmail: article?.author_email || (article?.author_id?.includes('@') ? article?.author_id : undefined),
        editorName: user?.user_metadata?.full_name || user?.email || 'RadarDesk Editorial Desk'
      });

      // Also record the revision requirements as an active Editorial Comment on the draft
      if (rejectionNotes.trim()) {
        const commentId = `edc-rev-${Date.now().toString(36)}`;
        const revisionComment = {
          id: commentId,
          article_id: article.id,
          author_id: user?.id || "editor",
          author_name: user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Editor",
          author_role: isAdmin ? "Administrator" : isRegionalEditor ? "Regional Editor" : isContentManager ? "Content Manager" : "Editor",
          content: `Editorial Revision Request: ${rejectionNotes.trim()}`,
          category: "feedback",
          status: "open",
          parent_id: null,
          created_at: new Date().toISOString(),
        };
        try {
          const res = await fetch("/api/editorial-comments", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(revisionComment),
          });
          if (!res.ok) {
            await db.from("editorial_comments").insert(revisionComment);
          }
        } catch {
          await db.from("editorial_comments").insert(revisionComment);
        }
      }

      toast.success("Draft returned to author with revision request email.");
      setRejectionModalOpen(false);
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

  // Floating In-Editor Image Toolbar
  const renderFloatingImageToolbar = () => {
    if (!hoveredImage) return null;
    return (
      <div
        style={{
          top: `${Math.max(8, hoveredImage.top + 8)}px`,
          left: `${Math.max(8, hoveredImage.left + hoveredImage.width - 280)}px`,
        }}
        className="absolute z-30 flex items-center gap-1.5 p-1.5 bg-slate-900/95 backdrop-blur-md text-white border border-slate-700/80 shadow-2xl rounded-xl text-xs transition-all animate-in fade-in zoom-in-95 duration-100"
        onMouseEnter={() => {
          setIsHoveringToolbar(true);
          if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
        }}
        onMouseLeave={() => {
          setIsHoveringToolbar(false);
          hoverTimeoutRef.current = setTimeout(() => {
            hoveredImage?.el?.classList.remove("tr-img-active");
            setHoveredImage(null);
            hoverTimeoutRef.current = null;
          }, 200);
        }}
      >
        {/* Edit Button (Pencil Icon) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openImageEditorModal(hoveredImage.el);
          }}
          className="flex items-center gap-1.5 px-2.5 py-1 bg-[#20a6eb] hover:bg-[#20a6eb]/90 text-white font-semibold rounded-lg shadow-sm transition-all"
          title="Edit Image, Caption & Dimensions"
        >
          <Pencil className="w-3.5 h-3.5" />
          <span>Edit</span>
        </button>

        <div className="w-[1px] h-4 bg-slate-700 mx-0.5" />

        {/* Quick Resize Width Pills */}
        <div className="flex items-center bg-slate-800 rounded-lg p-0.5">
          {(["100%", "75%", "50%", "25%"] as const).map((w) => (
            <button
              key={w}
              type="button"
              onClick={(e) => handleQuickWidth(w, e)}
              className="px-1.5 py-0.5 text-[10px] font-bold text-slate-300 hover:text-white hover:bg-slate-700 rounded transition-colors"
              title={`Resize to ${w}`}
            >
              {w}
            </button>
          ))}
        </div>

        <div className="w-[1px] h-4 bg-slate-700 mx-0.5" />

        {/* Quick Alignment */}
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={(e) => handleQuickAlign("left", e)}
            className="p-1 hover:bg-slate-800 rounded text-slate-300 hover:text-white transition-colors"
            title="Align Left (Wrap Text)"
          >
            <AlignLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => handleQuickAlign("center", e)}
            className="p-1 hover:bg-slate-800 rounded text-slate-300 hover:text-white transition-colors"
            title="Align Center (Block)"
          >
            <AlignCenter className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => handleQuickAlign("right", e)}
            className="p-1 hover:bg-slate-800 rounded text-slate-300 hover:text-white transition-colors"
            title="Align Right (Wrap Text)"
          >
            <AlignRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="w-[1px] h-4 bg-slate-700 mx-0.5" />

        {/* Delete */}
        <button
          type="button"
          onClick={handleDeleteImage}
          className="p-1 hover:bg-red-500/20 text-red-400 hover:text-red-300 rounded transition-colors"
          title="Remove Image"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  };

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
          className="prose prose-lg max-w-none text-foreground leading-relaxed [&_img]:rounded-xl [&_img]:my-6 [&_img]:w-full [&_figure]:my-6 [&_figcaption]:text-xs [&_figcaption]:text-muted-foreground [&_figcaption]:mt-2 [&_figcaption]:text-center [&_figcaption]:italic [&_blockquote]:border-l-4 [&_blockquote]:border-[#20a6eb] [&_blockquote]:pl-4 [&_blockquote]:py-1 [&_blockquote]:italic [&_blockquote]:text-muted-foreground [&_blockquote]:my-6 [&_h1]:font-heading [&_h1]:font-bold [&_h1]:text-3xl [&_h1]:mt-8 [&_h1]:mb-4 [&_h2]:font-heading [&_h2]:font-bold [&_h2]:text-2xl [&_h2]:mt-8 [&_h2]:mb-4 [&_h3]:font-heading [&_h3]:font-semibold [&_h3]:text-xl [&_h3]:mt-6 [&_h3]:mb-3 [&_h4]:font-heading [&_h4]:font-semibold [&_h4]:text-lg [&_h4]:mt-4 [&_h4]:mb-2 [&_p]:mb-4 [&_p]:text-base [&_p]:leading-relaxed [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_a]:text-[#20a6eb] [&_a]:underline [&_iframe]:w-full [&_iframe]:aspect-video [&_iframe]:rounded-xl [&_iframe]:my-6 [&_pre]:bg-muted [&_pre]:p-4 [&_pre]:rounded-xl [&_pre]:my-6 [&_pre]:overflow-x-auto [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-sm"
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
      <header className="sticky top-0 z-40 bg-card/90 backdrop-blur-xl border-b border-border px-4 py-2.5">
        <div className="container max-w-7xl flex flex-col gap-2.5">
          {/* Row 1: Navigation, View Mode Switcher & Editorial Tools (AP Style & Feedback) */}
          <div className="flex flex-wrap items-center justify-between gap-3">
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

            <div className="flex flex-wrap items-center gap-2">
              {/* View Mode Switcher (Canvas & Preview Article) */}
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
                  onClick={() => setViewMode("preview")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    viewMode === "preview"
                      ? "bg-background text-[#20a6eb] shadow-sm font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview Article</span>
                </button>
              </div>

              {/* Editorial Handbook & Feedback Toggles */}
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
                <span>RadarDesk AP Style</span>
              </button>

              <button
                type="button"
                onClick={() => setShowCommentsSidebar(!showCommentsSidebar)}
                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all ${
                  showCommentsSidebar
                    ? "bg-amber-500/15 border-amber-500 text-amber-600 dark:text-amber-400 font-bold"
                    : "bg-muted/60 border-border text-muted-foreground hover:text-foreground"
                }`}
                title="Editorial Feedback & Inline Comments"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Feedback</span>
                {openCommentsCount > 0 && (
                  <span className="px-1.5 py-0.2 bg-amber-500 text-white text-[10px] font-extrabold rounded-full">
                    {openCommentsCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Row 2: Publishing & Workflow Action Buttons */}
          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-border/60">
            {/* Reject Button for Reviewers */}
            {article?.status === 'pending' && canPublish && (
              <button
                onClick={handleRejectClick}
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
              <span>{isAlreadyPublished ? "Revert & Save as Draft" : "Save Draft"}</span>
            </button>

            {/* Submit for Review (Authors & Editors) */}
            <button
              onClick={() => handleSaveAction('pending')}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#20a6eb]/10 text-[#20a6eb] hover:bg-[#20a6eb]/20 text-xs font-bold rounded-lg transition-colors disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isAlreadyPublished ? "Revert & Set Back to Pending Review" : "Submit for Review"}</span>
            </button>

            {/* View Live on Website Button */}
            {(liveWpUrl || article?.wp_post_url) && (
              <a
                href={liveWpUrl || article?.wp_post_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs font-bold rounded-lg hover:bg-emerald-500/20 transition-all"
                title="View live post on travelradar.aero"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Live on Website</span>
                <ExternalLink className="w-3 h-3 opacity-70" />
              </a>
            )}

            {/* Manual Push / Sync to Website */}
            {article?.id && canPublish && (
              <button
                type="button"
                onClick={handleManualWpSync}
                disabled={syncingWp || saving}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-muted text-foreground hover:bg-muted/80 text-xs font-semibold rounded-lg border border-border transition-colors disabled:opacity-50"
                title="Sync and update the public article on travelradar.aero"
              >
                {syncingWp ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#20a6eb]" />
                ) : (
                  <Globe className="w-3.5 h-3.5 text-[#20a6eb]" />
                )}
                <span>Sync &amp; Update Public Article</span>
              </button>
            )}

            {/* Publish Live to Website / Publish Changes (if Authorized) */}
            {canPublish && (
              <button
                onClick={() => handleSaveAction('published')}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#20a6eb] text-white text-xs font-bold rounded-lg hover:bg-[#20a6eb]/90 transition-all shadow-sm shadow-[#20a6eb]/25 disabled:opacity-50"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{isAlreadyPublished ? "Publish Changes" : "Publish Live to Website"}</span>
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
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Story Body</label>
                      <button
                        type="button"
                        onClick={() => setImageModalOpen(true)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#20a6eb] hover:underline"
                      >
                        <Camera className="w-3.5 h-3.5" /> Web Image
                      </button>
                    </div>
                    <div 
                      className="relative bg-background rounded-xl border border-border focus-within:border-[#20a6eb] focus-within:ring-2 focus-within:ring-[#20a6eb]/20 transition-all shadow-sm"
                      onMouseMove={handleEditorMouseMove}
                      onMouseUp={handleEditorMouseUp}
                      onClick={handleEditorClick}
                    >
                      <ReactQuill
                        ref={quillRef}
                        theme="snow"
                        value={content}
                        onChange={handleQuillChange}
                        modules={modules}
                        formats={formats}
                        className="min-h-[500px] flex flex-col"
                        placeholder="Write your story here with rich formatting..."
                      />
                      {renderFloatingImageToolbar()}
                      {renderFloatingCommentWidget()}
                    </div>
                  </div>

                  {/* End-of-Draft Editorial Feedback in Split Mode */}
                  <EndOfDraftEditorialFeedback
                    articleId={article?.id}
                    articleTitle={title}
                    onOpenSidebar={() => setShowCommentsSidebar(true)}
                    openCommentsCount={openCommentsCount}
                  />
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
                      <span className="text-xs text-muted-foreground">Paste the URL of any image address for your feature image. This saves server space.</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs text-muted-foreground mb-1 block font-semibold">Image URL</label>
                        <input
                          type="url"
                          value={imageUrl}
                          onChange={(e) => handleImageUrlChange(e.target.value)}
                          placeholder="https://images.unsplash.com/... or airline press CDN"
                          className="w-full px-3.5 py-2 bg-background border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#20a6eb]/30 text-foreground"
                        />
                        {isResolvingCoverUnsplash && (
                          <p className="text-[11px] text-[#20a6eb] mt-1 font-medium animate-pulse">
                            Resolving Unsplash link to direct image URL...
                          </p>
                        )}
                        {!isResolvingCoverUnsplash && imageUrl && imageUrl.includes("unsplash.com/photos/") && (
                          <p className="text-[11px] text-amber-500 mt-1 font-medium">
                            ⚠️ Unsplash web page link detected. Right-click the photo on Unsplash and choose &quot;Copy Image Address&quot; for the direct CDN link.
                          </p>
                        )}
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

                    {/* Live Thumbnail Preview with Hover Edit Actions */}
                    {imageUrl && (
                      <div className="relative rounded-xl overflow-hidden border border-border group max-h-56 mt-2">
                        <img 
                          key={imageUrl}
                          src={imageUrl} 
                          alt="Cover preview" 
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" 
                          onLoad={(e) => {
                            (e.target as HTMLElement).style.display = 'block';
                          }}
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                            if (imageUrl.includes("unsplash.com/photos/")) {
                              toast.error("Unsplash web page links cannot be loaded directly. Please right-click the photo on Unsplash and choose 'Copy Image Address'.");
                            } else {
                              toast.error("Failed to load image from URL. Please check the link.");
                            }
                          }}
                        />
                        <div className="absolute bottom-2 left-2 bg-black/70 backdrop-blur text-white text-[10px] px-2 py-1 rounded">
                          Credit: {imageCredit || "Pending Attribution"}
                        </div>

                        {/* Hover Edit Overlay */}
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const inputEl = document.querySelector('input[placeholder*="https://images.unsplash.com"]') as HTMLInputElement;
                              if (inputEl) {
                                inputEl.focus();
                                inputEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-slate-900 font-bold rounded-lg text-xs hover:bg-slate-100 shadow-md transition-all"
                          >
                            <Pencil className="w-3.5 h-3.5 text-[#20a6eb]" />
                            <span>Edit Cover</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setImageUrl("");
                              setImageCredit("");
                              toast.success("Cover image cleared");
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-destructive text-destructive-foreground font-semibold rounded-lg text-xs hover:opacity-90 shadow-md transition-all"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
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
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          Full Story Content *
                        </label>
                        <span className="text-[11px] font-medium text-muted-foreground hidden sm:inline">
                          (Headings, Fonts, Colors, Code, Quotes, Lists & Video Embeds)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setImageModalOpen(true)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#20a6eb] hover:underline"
                      >
                        <Camera className="w-3.5 h-3.5" /> Insert Image by Web URL
                      </button>
                    </div>

                    <div 
                      className="relative bg-background rounded-2xl border border-border focus-within:border-[#20a6eb] focus-within:ring-2 focus-within:ring-[#20a6eb]/20 transition-all shadow-sm"
                      onMouseMove={handleEditorMouseMove}
                      onMouseUp={handleEditorMouseUp}
                      onClick={handleEditorClick}
                    >
                      <ReactQuill
                        ref={quillRef}
                        theme="snow"
                        value={content}
                        onChange={handleQuillChange}
                        modules={modules}
                        formats={formats}
                        className="min-h-[540px] flex flex-col"
                        placeholder="Write your story here with comprehensive rich formatting (headings, quotes, lists, media, styling)..."
                      />
                      {renderFloatingImageToolbar()}
                      {renderFloatingCommentWidget()}
                    </div>
                  </div>

                  {/* End-of-Draft Editorial Feedback */}
                  <EndOfDraftEditorialFeedback
                    articleId={article?.id}
                    articleTitle={title}
                    onOpenSidebar={() => setShowCommentsSidebar(true)}
                    openCommentsCount={openCommentsCount}
                  />

                  {/* SEO & Meta Tag Settings */}
                  <div className="border-t border-border pt-6 mt-4">
                    <h3 className="font-heading font-bold text-base text-foreground mb-4 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#20a6eb]" />
                      Search Engine Optimization (SEO)
                    </h3>
                    <div className="mb-4">
                      <label className="text-xs text-muted-foreground font-semibold mb-1 block">Meta Title</label>
                      <input
                        type="text"
                        value={seoTitle}
                        onChange={(e) => setSeoTitle(e.target.value)}
                        placeholder="Custom headline for Google..."
                        className="w-full px-3.5 py-2 bg-muted/40 border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#20a6eb]/30 text-foreground"
                      />
                    </div>
                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs text-muted-foreground font-semibold block">
                          Yoast SEO Keyphrases (1 Focus + up to 3 Related, max 4 — one phrase per box)
                        </label>
                        <span className="text-[10px] text-muted-foreground">Commas disabled</span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {seoKeyphrases.map((kp, idx) => (
                          <div key={idx}>
                            <label className="text-[11px] font-medium text-muted-foreground mb-1 flex items-center gap-1.5">
                              <span>{idx === 0 ? "Focus Keyphrase (Primary)" : `Related Keyphrase ${idx}`}</span>
                              <span className={`px-1.5 py-0.5 rounded text-[9px] font-semibold ${idx === 0 ? "bg-[#20a6eb]/15 text-[#20a6eb]" : "bg-muted text-muted-foreground"}`}>
                                {idx === 0 ? "Yoast Focus" : "Yoast Related"}
                              </span>
                            </label>
                            <input
                              type="text"
                              value={kp}
                              onChange={(e) => handleKeyphraseChange(idx, e.target.value)}
                              placeholder={
                                idx === 0
                                  ? "e.g. Delta Air Lines route cuts"
                                  : idx === 1
                                  ? "e.g. Delta"
                                  : idx === 2
                                  ? "e.g. Delta Air Lines"
                                  : "e.g. Winter flight schedule"
                              }
                              className="w-full px-3.5 py-2 bg-muted/40 border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#20a6eb]/30 text-foreground"
                            />
                          </div>
                        ))}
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
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => handleSaveAction('draft')}
                        disabled={saving}
                        className="px-4 py-2 bg-muted hover:bg-muted/80 text-foreground text-xs font-semibold rounded-xl transition-colors"
                      >
                        {isAlreadyPublished ? "Revert & Save as Draft" : "Save Draft"}
                      </button>
                      <button
                        onClick={() => handleSaveAction('pending')}
                        disabled={saving}
                        className="px-4 py-2 bg-[#20a6eb]/10 hover:bg-[#20a6eb]/20 text-[#20a6eb] text-xs font-bold rounded-xl transition-colors"
                      >
                        {isAlreadyPublished ? "Revert & Set Back to Pending Review" : "Submit for Editorial Review"}
                      </button>
                      {canPublish && (
                        <button
                          onClick={() => handleSaveAction('published')}
                          disabled={saving}
                          className="px-5 py-2 bg-[#20a6eb] hover:bg-[#20a6eb]/90 text-white text-xs font-bold rounded-xl transition-all shadow-sm shadow-[#20a6eb]/25"
                        >
                          {isAlreadyPublished ? "Publish Changes" : "Publish Live to Website"}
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

        {/* Slide-out Editorial Comments & Feedback Drawer */}
        <EditorialCommentsSidebar
          articleId={article?.id}
          articleTitle={title}
          quillRef={quillRef}
          isOpen={showCommentsSidebar}
          onClose={() => setShowCommentsSidebar(false)}
          onCommentsCountChange={setOpenCommentsCount}
        />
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
                onChange={(e) => handleInsertImageUrlChange(e.target.value)}
                placeholder="https://images.unsplash.com/... or airline press CDN"
                className="w-full px-3 py-2 bg-muted/50 border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#20a6eb]/40"
              />
              {isResolvingInsertUnsplash && (
                <p className="text-[11px] text-[#20a6eb] mt-1 font-medium animate-pulse">
                  Resolving Unsplash link to direct image URL...
                </p>
              )}
              {!isResolvingInsertUnsplash && insertImageUrl && insertImageUrl.includes("unsplash.com/photos/") && (
                <p className="text-[11px] text-amber-500 mt-1 font-medium">
                  ⚠️ Unsplash web page link detected. Right-click the photo on Unsplash and choose &quot;Copy Image Address&quot; for the direct CDN link.
                </p>
              )}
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
                  key={insertImageUrl}
                  src={insertImageUrl} 
                  alt="Preview" 
                  className="w-full h-full object-cover" 
                  onLoad={(e) => {
                    (e.target as HTMLElement).style.display = 'block';
                  }}
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                    if (insertImageUrl.includes("unsplash.com/photos/")) {
                      toast.error("Unsplash web page links cannot be loaded directly. Please right-click the photo on Unsplash and choose 'Copy Image Address'.");
                    } else {
                      toast.error("Could not load image URL");
                    }
                  }}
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

      {/* Editorial Rejection & Revision Notes Dialog with SMTP Notification */}
      <Dialog open={rejectionModalOpen} onOpenChange={setRejectionModalOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-5 h-5 text-destructive" />
              Return Story to Author with Revisions
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Provide constructive feedback and required changes. An automated email notification with these notes will be sent immediately to the author via <strong>hello@travelradar.aero</strong>.
            </p>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1 block">
                Editor Notes & Revision Requirements *
              </label>
              <textarea
                value={rejectionNotes}
                onChange={(e) => setRejectionNotes(e.target.value)}
                rows={4}
                placeholder="e.g. Please add source attribution for the airline quotes in paragraph 3, and ensure the cover photo credit complies with RadarDesk AP Style."
                className="w-full px-3.5 py-2.5 bg-muted/40 border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-destructive/30 text-foreground resize-y"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setRejectionModalOpen(false)}
                className="px-3.5 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmRejection}
                disabled={rejecting}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold bg-destructive text-destructive-foreground rounded-lg hover:opacity-90 transition-all shadow-sm disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{rejecting ? "Sending Email..." : "Return & Email Author"}</span>
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Comprehensive In-Editor Image Edit & Customization Dialog */}
      <Dialog open={editImageModalOpen} onOpenChange={setEditImageModalOpen}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil className="w-4 h-4 text-[#20a6eb]" />
              Edit Embedded Image, Caption & Dimensions
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Live Image Preview */}
            {modalImageUrl && (
              <div className="relative rounded-xl overflow-hidden border border-border bg-muted/40 max-h-48 flex items-center justify-center p-2">
                <img
                  src={modalImageUrl}
                  alt="Preview"
                  style={{
                    width: modalImageWidth,
                    borderRadius: modalImageRounded,
                    maxHeight: "170px",
                    objectFit: "cover"
                  }}
                  onError={() => toast.error("Could not load image URL preview")}
                />
              </div>
            )}

            {/* Image URL */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-muted-foreground">Image Source Web URL</label>
                {isResolvingEditUnsplash && (
                  <span className="text-[10px] text-[#20a6eb] animate-pulse">Resolving Unsplash link...</span>
                )}
              </div>
              <input
                type="url"
                value={modalImageUrl}
                onChange={(e) => handleModalImageUrlChange(e.target.value)}
                placeholder="https://images.unsplash.com/... or direct image link"
                className="w-full px-3 py-2 bg-muted/50 border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#20a6eb]/40"
              />
            </div>

            {/* Resize / Width Presets */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Width / Display Size</label>
                <span className="text-xs font-bold text-[#20a6eb]">{modalImageWidth}</span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { label: "100% (Banner)", val: "100%" },
                  { label: "75% (Large)", val: "75%" },
                  { label: "50% (Half)", val: "50%" },
                  { label: "25% (Thumb)", val: "25%" },
                ].map((item) => (
                  <button
                    key={item.val}
                    type="button"
                    onClick={() => setModalImageWidth(item.val)}
                    className={`py-1.5 px-2 text-[11px] font-semibold rounded-lg border transition-all ${
                      modalImageWidth === item.val
                        ? "bg-[#20a6eb] text-white border-[#20a6eb] shadow-sm"
                        : "bg-muted/40 text-foreground border-border hover:bg-muted"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Alignment Selector */}
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">Alignment & Flow</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "center", label: "Center (Block)", icon: AlignCenter },
                  { id: "left", label: "Left (Wrap)", icon: AlignLeft },
                  { id: "right", label: "Right (Wrap)", icon: AlignRight },
                ].map((item) => {
                  const Icon = item.icon;
                  const isActive = modalImageAlign === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setModalImageAlign(item.id as any)}
                      className={`flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg border text-xs font-medium transition-all ${
                        isActive
                          ? "bg-[#20a6eb]/10 border-[#20a6eb] text-[#20a6eb] font-semibold"
                          : "bg-muted/30 border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Caption & Photo Credit */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-muted-foreground mb-1 block">Caption Text</label>
                <input
                  type="text"
                  value={modalImageCaption}
                  onChange={(e) => setModalImageCaption(e.target.value)}
                  placeholder="e.g. Flight deck instruments during descent"
                  className="w-full px-3 py-2 bg-muted/50 border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#20a6eb]/40"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-muted-foreground mb-1 block">Photo Credit (AP Style)</label>
                <input
                  type="text"
                  value={modalImageCredit}
                  onChange={(e) => setModalImageCredit(e.target.value)}
                  placeholder="e.g. Airbus S.A.S. / P. Pigeyre"
                  className="w-full px-3 py-2 bg-muted/50 border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#20a6eb]/40"
                />
              </div>
            </div>

            {/* Alt Text */}
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1 block">Alt Text (Accessibility & SEO)</label>
              <input
                type="text"
                value={modalImageAlt}
                onChange={(e) => setModalImageAlt(e.target.value)}
                placeholder="Description of the image for screen readers"
                className="w-full px-3 py-2 bg-muted/50 border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#20a6eb]/40"
              />
            </div>

            {/* Corner Radius */}
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">Corner Styling</label>
              <div className="flex gap-2">
                {[
                  { label: "Rounded (12px)", val: "12px" },
                  { label: "Soft (6px)", val: "6px" },
                  { label: "Square (0px)", val: "0px" },
                ].map((r) => (
                  <button
                    key={r.val}
                    type="button"
                    onClick={() => setModalImageRounded(r.val)}
                    className={`px-3 py-1 text-xs rounded-lg border transition-all ${
                      modalImageRounded === r.val
                        ? "bg-primary/10 border-primary text-primary font-semibold"
                        : "bg-muted/30 border-border text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Modal Action Buttons */}
            <div className="flex items-center justify-between pt-3 border-t border-border">
              <button
                type="button"
                onClick={() => handleDeleteImage()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove Image</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditImageModalOpen(false)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveModalImage}
                  className="px-4 py-1.5 text-xs font-bold bg-[#20a6eb] text-white rounded-lg hover:bg-[#20a6eb]/90 transition-colors shadow-sm"
                >
                  Save & Apply Changes
                </button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ArticleEditor;
