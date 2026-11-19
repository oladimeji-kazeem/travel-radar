import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { db } from "@/lib/db";
import { toast } from "sonner";
import { 
  MessageSquare, 
  MessageSquarePlus, 
  CheckCircle2, 
  CornerDownRight, 
  Quote, 
  Send, 
  Trash2, 
  X, 
  Filter, 
  Check, 
  Clock, 
  User, 
  AlertCircle,
  HelpCircle
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

export interface EditorialComment {
  id: string;
  article_id: string;
  author_id: string;
  author_name: string;
  author_role: string;
  selected_text?: string;
  content: string;
  category?: "feedback" | "fact_check" | "ap_style" | "attribution" | "grammar";
  status: "open" | "resolved";
  resolved_by?: string;
  resolved_at?: string;
  parent_id?: string | null;
  created_at: string;
  replies?: EditorialComment[];
}

interface EditorialCommentsProps {
  articleId?: string;
  articleTitle?: string;
  quillRef: React.RefObject<any>;
  isOpen: boolean;
  onClose: () => void;
  onCommentsCountChange?: (count: number) => void;
}

const CATEGORY_CONFIG: Record<string, { label: string; color: string; border: string }> = {
  feedback: { label: "General Feedback", color: "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300", border: "border-blue-200" },
  fact_check: { label: "Fact Check", color: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300", border: "border-amber-200" },
  ap_style: { label: "AP Style / Tone", color: "bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300", border: "border-purple-200" },
  attribution: { label: "Source Attribution", color: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300", border: "border-emerald-200" },
  grammar: { label: "Grammar / Typo", color: "bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300", border: "border-rose-200" },
};

export const EditorialCommentsSidebar = ({
  articleId,
  articleTitle,
  quillRef,
  isOpen,
  onClose,
  onCommentsCountChange,
}: EditorialCommentsProps) => {
  const { user, isAdmin, isRegionalEditor, isContentManager, isEditor } = useAuth();
  const [comments, setComments] = useState<EditorialComment[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<"all" | "open" | "resolved">("open");
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null);

  // New general comment input
  const [newGeneralContent, setNewGeneralContent] = useState("");
  const [newGeneralCategory, setNewGeneralCategory] = useState<string>("feedback");
  const [submitting, setSubmitting] = useState(false);

  // Determine user role label
  const userRole = isAdmin
    ? "Administrator"
    : isRegionalEditor
    ? "Regional Editor"
    : isContentManager
    ? "Content Manager"
    : isEditor
    ? "Editor"
    : "Writer";

  const fetchComments = async () => {
    if (!articleId) return;
    setLoading(true);
    try {
      // 1. Try backend API
      const res = await fetch(`/api/editorial-comments?article_id=${encodeURIComponent(articleId)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.data) {
          setComments(data.data);
          const openCount = data.data.filter((c: any) => c.status === "open").length;
          onCommentsCountChange?.(openCount);
          return;
        }
      }
    } catch (e) {
      // Fallback to local storage query builder
    }

    try {
      const { data } = await db
        .from("editorial_comments")
        .select("*")
        .eq("article_id", articleId)
        .order("created_at", { ascending: true });

      const all = (data || []) as EditorialComment[];
      const parents = all.filter((c) => !c.parent_id);
      const replies = all.filter((c) => !!c.parent_id);

      const threaded = parents.map((p) => ({
        ...p,
        replies: replies.filter((r) => r.parent_id === p.id),
      }));

      setComments(threaded);
      const openCount = threaded.filter((c) => c.status === "open").length;
      onCommentsCountChange?.(openCount);
    } catch (err) {
      console.error("Failed to load editorial comments", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComments();
  }, [articleId]);

  // Create new comment or reply
  const handleCreateComment = async (
    content: string,
    category: string,
    selectedText?: string,
    parentId?: string
  ) => {
    if (!content.trim() || !articleId) return;
    setSubmitting(true);
    const commentId = `edc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const newComment: EditorialComment = {
      id: commentId,
      article_id: articleId,
      author_id: user?.id || "editor-guest",
      author_name: user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Editor",
      author_role: userRole,
      selected_text: selectedText || undefined,
      content: content.trim(),
      category: category as any,
      status: "open",
      parent_id: parentId || null,
      created_at: new Date().toISOString(),
      replies: [],
    };

    try {
      // Try API first
      const res = await fetch("/api/editorial-comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newComment),
      });

      if (!res.ok) {
        // Fallback to local db
        await db.from("editorial_comments").insert(newComment);
      }

      toast.success(parentId ? "Reply posted!" : "Editorial comment added!");
      if (!parentId) {
        setNewGeneralContent("");
      } else {
        setReplyText((prev) => ({ ...prev, [parentId]: "" }));
        setActiveReplyId(null);
      }
      fetchComments();
    } catch (e: any) {
      toast.error("Failed to post comment");
    } finally {
      setSubmitting(false);
    }
  };

  // Toggle resolve status
  const handleToggleResolve = async (comment: EditorialComment) => {
    const newStatus = comment.status === "open" ? "resolved" : "open";
    const resolverName = user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Editor";

    try {
      const res = await fetch(`/api/editorial-comments/${comment.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: newStatus,
          resolved_by: newStatus === "resolved" ? resolverName : null,
        }),
      });

      if (!res.ok) {
        await db.from("editorial_comments").update({
          status: newStatus,
          resolved_by: newStatus === "resolved" ? resolverName : null,
          resolved_at: newStatus === "resolved" ? new Date().toISOString() : null,
        }).eq("id", comment.id);
      }

      toast.success(newStatus === "resolved" ? "Comment marked as resolved ✓" : "Comment re-opened");
      fetchComments();
    } catch (e) {
      toast.error("Could not update comment status");
    }
  };

  // Delete comment
  const handleDeleteComment = async (id: string) => {
    try {
      await fetch(`/api/editorial-comments/${id}`, { method: "DELETE" });
      await db.from("editorial_comments").delete().eq("id", id);
      toast.success("Comment deleted");
      fetchComments();
    } catch (e) {
      toast.error("Could not delete comment");
    }
  };

  // Jump to quoted text in Quill editor
  const handleJumpToText = (snippet?: string) => {
    if (!snippet || !quillRef?.current) return;
    const quill = quillRef.current.getEditor();
    if (!quill) return;

    const fullText = quill.getText();
    const index = fullText.indexOf(snippet);
    if (index !== -1) {
      quill.setSelection(index, snippet.length);
      const bounds = quill.getBounds(index, snippet.length);
      const editorEl = quill.root;
      if (editorEl) {
        editorEl.scrollTop = Math.max(0, bounds.top - 120);
      }
      toast.info(`Focused text: "${snippet.slice(0, 30)}..."`);
    } else {
      toast.info("Selected text might have been modified since this comment was created.");
    }
  };

  const filteredComments = comments.filter((c) => {
    if (filter === "open") return c.status === "open";
    if (filter === "resolved") return c.status === "resolved";
    return true;
  });

  const openCount = comments.filter((c) => c.status === "open").length;

  if (!isOpen) return null;

  return (
    <aside className="fixed inset-y-0 right-0 z-50 w-full sm:w-[440px] bg-card/98 backdrop-blur-2xl border-l border-border shadow-2xl flex flex-col animate-in slide-in-from-right duration-200">
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between gap-3 bg-muted/40">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-[#20a6eb]" />
          <div>
            <h2 className="font-heading font-extrabold text-sm text-foreground flex items-center gap-2">
              Editorial Feedback
              {openCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-600 border border-amber-500/25">
                  {openCount} Open
                </span>
              )}
            </h2>
            <p className="text-[11px] text-muted-foreground truncate max-w-[240px]">
              {articleTitle || "Current Draft Story"}
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          title="Close Comments Panel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="px-4 py-2 border-b border-border bg-background/50 flex items-center justify-between text-xs">
        <div className="flex items-center gap-1 bg-muted p-0.5 rounded-lg">
          <button
            onClick={() => setFilter("open")}
            className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
              filter === "open" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Open ({openCount})
          </button>
          <button
            onClick={() => setFilter("all")}
            className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
              filter === "all" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            All ({comments.length})
          </button>
          <button
            onClick={() => setFilter("resolved")}
            className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
              filter === "resolved" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Resolved ({comments.filter((c) => c.status === "resolved").length})
          </button>
        </div>

        <span className="text-[11px] text-muted-foreground hidden sm:inline">
          Highlight text to quote
        </span>
      </div>

      {/* Comments List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {loading ? (
          <div className="text-center py-12 text-xs text-muted-foreground">
            Loading editorial review threads...
          </div>
        ) : filteredComments.length === 0 ? (
          <div className="text-center py-12 px-4 bg-muted/20 rounded-2xl border border-dashed border-border">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
            <p className="font-heading font-bold text-sm text-foreground">
              {filter === "open" ? "No open feedback items" : "No comments found"}
            </p>
            <p className="text-xs text-muted-foreground mt-1 max-w-[280px] mx-auto">
              Highlight any sentence in the story to leave an inline comment, or write an overall review note below.
            </p>
          </div>
        ) : (
          filteredComments.map((comment) => {
            const cat = CATEGORY_CONFIG[comment.category || "feedback"] || CATEGORY_CONFIG.feedback;
            const isResolved = comment.status === "resolved";

            return (
              <div
                key={comment.id}
                className={`rounded-2xl border p-4 transition-all space-y-3 ${
                  isResolved
                    ? "bg-muted/30 border-border/60 opacity-75"
                    : "bg-card border-border shadow-sm hover:border-[#20a6eb]/40"
                }`}
              >
                {/* Quoted Text Snippet (Google Docs Style) */}
                {comment.selected_text && (
                  <button
                    type="button"
                    onClick={() => handleJumpToText(comment.selected_text)}
                    className="w-full text-left bg-amber-500/10 hover:bg-amber-500/15 border-l-4 border-amber-500 rounded-r-xl p-2.5 transition-colors group"
                    title="Click to jump to this text in the editor"
                  >
                    <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400 mb-1">
                      <Quote className="w-3 h-3" />
                      <span>Quoted Text:</span>
                    </div>
                    <p className="text-xs text-foreground italic line-clamp-3">
                      "{comment.selected_text}"
                    </p>
                  </button>
                )}

                {/* Author & Meta */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center border border-primary/20">
                      {comment.author_name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-foreground">
                          {comment.author_name}
                        </span>
                        <span className="text-[10px] font-semibold px-1.5 py-0.2 bg-muted text-muted-foreground rounded">
                          {comment.author_role}
                        </span>
                      </div>
                      <span className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                        <Clock className="w-2.5 h-2.5" />
                        {new Date(comment.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>

                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${cat.color} ${cat.border}`}>
                    {cat.label}
                  </span>
                </div>

                {/* Comment Body */}
                <p className="text-xs text-foreground leading-relaxed whitespace-pre-wrap pl-1">
                  {comment.content}
                </p>

                {/* Resolution Status Bar */}
                {isResolved && comment.resolved_by && (
                  <div className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-2.5 py-1 flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" />
                    <span>Resolved by {comment.resolved_by}</span>
                  </div>
                )}

                {/* Replies Thread */}
                {comment.replies && comment.replies.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-border/60 pl-3">
                    {comment.replies.map((reply) => (
                      <div key={reply.id} className="bg-muted/40 rounded-xl p-2.5 space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-foreground">{reply.author_name}</span>
                          <span className="text-[10px] text-muted-foreground">
                            {new Date(reply.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-xs text-foreground/90">{reply.content}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Action Buttons: Reply, Resolve, Delete */}
                <div className="flex items-center justify-between pt-2 border-t border-border/50 text-xs">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveReplyId(activeReplyId === comment.id ? null : comment.id)}
                      className="text-[#20a6eb] hover:underline font-semibold flex items-center gap-1 text-[11px]"
                    >
                      <CornerDownRight className="w-3 h-3" />
                      <span>Reply</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleResolve(comment)}
                      className={`font-semibold flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md transition-colors ${
                        isResolved
                          ? "text-muted-foreground hover:text-foreground hover:bg-muted"
                          : "text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                      }`}
                    >
                      <Check className="w-3 h-3" />
                      <span>{isResolved ? "Re-open" : "Resolve"}</span>
                    </button>
                  </div>

                  {(isAdmin || isRegionalEditor || user?.id === comment.author_id) && (
                    <button
                      type="button"
                      onClick={() => handleDeleteComment(comment.id)}
                      className="text-destructive/70 hover:text-destructive p-1 rounded hover:bg-destructive/10 transition-colors"
                      title="Delete Thread"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Reply Form */}
                {activeReplyId === comment.id && (
                  <div className="pt-2 flex items-center gap-2">
                    <input
                      type="text"
                      value={replyText[comment.id] || ""}
                      onChange={(e) => setReplyText({ ...replyText, [comment.id]: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleCreateComment(replyText[comment.id] || "", "feedback", undefined, comment.id);
                        }
                      }}
                      placeholder="Write a reply..."
                      className="flex-1 px-3 py-1.5 bg-muted/60 border border-border rounded-xl text-xs outline-none focus:ring-1 focus:ring-[#20a6eb]"
                    />
                    <button
                      type="button"
                      onClick={() => handleCreateComment(replyText[comment.id] || "", "feedback", undefined, comment.id)}
                      disabled={submitting || !replyText[comment.id]?.trim()}
                      className="p-1.5 bg-[#20a6eb] text-white rounded-lg hover:bg-[#20a6eb]/90 disabled:opacity-50 transition-colors"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* New General Editorial Comment Box at Bottom */}
      <div className="p-4 border-t border-border bg-card space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-foreground flex items-center gap-1.5">
            <MessageSquarePlus className="w-3.5 h-3.5 text-[#20a6eb]" />
            Add Overall Story Feedback
          </span>
          <select
            value={newGeneralCategory}
            onChange={(e) => setNewGeneralCategory(e.target.value)}
            className="text-[11px] bg-muted/60 border border-border rounded-lg px-2 py-1 outline-none text-foreground font-semibold"
          >
            <option value="feedback">General Feedback</option>
            <option value="fact_check">Fact Check</option>
            <option value="ap_style">AP Style / Tone</option>
            <option value="attribution">Attribution</option>
            <option value="grammar">Grammar / Typo</option>
          </select>
        </div>

        <div className="flex gap-2">
          <textarea
            value={newGeneralContent}
            onChange={(e) => setNewGeneralContent(e.target.value)}
            placeholder="Leave overarching review feedback or instructions for the writer..."
            rows={2}
            className="flex-1 p-2.5 bg-muted/40 border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#20a6eb]/30 text-foreground resize-none"
          />
          <button
            type="button"
            onClick={() => handleCreateComment(newGeneralContent, newGeneralCategory)}
            disabled={submitting || !newGeneralContent.trim()}
            className="px-3 bg-[#20a6eb] hover:bg-[#20a6eb]/90 text-white rounded-xl flex items-center justify-center disabled:opacity-50 transition-all shadow-sm"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};

/**
 * End-of-Draft Editorial Feedback Section
 * Renders directly at the bottom of the article editor canvas.
 */
export const EndOfDraftEditorialFeedback = ({
  articleId,
  articleTitle,
  onOpenSidebar,
  openCommentsCount = 0,
}: {
  articleId?: string;
  articleTitle?: string;
  onOpenSidebar: () => void;
  openCommentsCount?: number;
}) => {
  return (
    <div className="border border-border/80 rounded-2xl p-6 bg-card/60 backdrop-blur shadow-sm space-y-4 mt-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-[#20a6eb]/10 text-[#20a6eb] rounded-xl">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-heading font-extrabold text-base text-foreground">
              Editorial Feedback & Peer Review
            </h3>
            <p className="text-xs text-muted-foreground">
              Reviewer comments, AP style suggestions, and revision requirements.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenSidebar}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#20a6eb] hover:bg-[#20a6eb]/90 text-white text-xs font-bold rounded-xl shadow-sm transition-all"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>View All Feedback Threads ({openCommentsCount})</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-muted-foreground">
        <div className="p-3 bg-muted/30 border border-border rounded-xl">
          <span className="font-bold text-foreground block mb-1">💡 Google Docs Style</span>
          <span>Highlight any text in the story above to anchor an inline comment directly to that sentence.</span>
        </div>
        <div className="p-3 bg-muted/30 border border-border rounded-xl">
          <span className="font-bold text-foreground block mb-1">🔄 Two-Way Discussion</span>
          <span>Writers can answer editorial inquiries and discuss revisions before final publication.</span>
        </div>
        <div className="p-3 bg-muted/30 border border-border rounded-xl">
          <span className="font-bold text-foreground block mb-1">✓ Resolve When Done</span>
          <span>Check off resolved items once factual checks or source attributions are completed.</span>
        </div>
      </div>
    </div>
  );
};

