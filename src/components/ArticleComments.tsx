import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { MessageSquare, Send, Trash2 } from "lucide-react";
import { format } from "date-fns";

export const ArticleComments = ({ articleId }: { articleId: string }) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [newComment, setNewComment] = useState("");

  const { data: comments, isLoading } = useQuery({
    queryKey: ["comments", articleId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("comments")
        .select(`
          id,
          content,
          created_at,
          user_id,
          profiles:user_id (display_name, avatar_url)
        `)
        .eq("article_id", articleId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data || [];
    },
  });

  const postMutation = useMutation({
    mutationFn: async (content: string) => {
      const { error } = await supabase.from("comments").insert({
        article_id: articleId,
        user_id: user?.id,
        content,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setNewComment("");
      queryClient.invalidateQueries({ queryKey: ["comments", articleId] });
      toast.success("Comment posted!");
    },
    onError: (err: any) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (commentId: string) => {
      const { error } = await supabase.from("comments").delete().eq("id", commentId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments", articleId] });
      toast.success("Comment deleted");
    },
    onError: (err: any) => toast.error(err.message),
  });

  return (
    <div className="mt-12 pt-12 border-t border-border">
      <h3 className="font-heading font-extrabold text-2xl mb-8 flex items-center gap-2">
        <MessageSquare className="w-6 h-6 text-primary" />
        Comments ({comments?.length || 0})
      </h3>

      {/* Comment Form */}
      {user ? (
        <div className="mb-10 bg-muted/30 p-4 rounded-xl border border-border">
          <textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Share your thoughts..."
            className="w-full bg-background border border-border rounded-lg p-3 text-sm focus:ring-2 focus:ring-primary/20 outline-none resize-y min-h-[80px] mb-3"
          />
          <div className="flex justify-end">
            <button
              onClick={() => {
                if (newComment.trim()) postMutation.mutate(newComment.trim());
              }}
              disabled={postMutation.isPending || !newComment.trim()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              <Send className="w-4 h-4" />
              {postMutation.isPending ? "Posting..." : "Post Comment"}
            </button>
          </div>
        </div>
      ) : (
        <div className="mb-10 p-4 rounded-xl border border-border bg-muted/50 text-center">
          <p className="text-muted-foreground text-sm">Please sign in to leave a comment.</p>
        </div>
      )}

      {/* Comment List */}
      <div className="space-y-6">
        {isLoading ? (
          <p className="text-muted-foreground">Loading comments...</p>
        ) : comments?.length === 0 ? (
          <p className="text-muted-foreground italic">No comments yet. Be the first to start the discussion!</p>
        ) : (
          comments?.map((comment: any) => (
            <div key={comment.id} className="flex gap-4 group">
              <div className="w-10 h-10 rounded-full bg-[#20a6eb]/15 flex items-center justify-center shrink-0">
                <span className="font-bold text-[#20a6eb] text-sm">
                  {(comment.profiles?.display_name || "U")[0].toUpperCase()}
                </span>
              </div>
              <div className="flex-1">
                <div className="bg-card border border-border border-l-2 border-l-[#20a6eb] p-4 rounded-2xl rounded-tl-none">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-sm">
                      {comment.profiles?.display_name || "Anonymous User"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(comment.created_at), "MMM d, yyyy h:mm a")}
                    </span>
                  </div>
                  <p className="text-sm text-foreground whitespace-pre-wrap">{comment.content}</p>
                </div>
                {user && user.id === comment.user_id && (
                  <button
                    onClick={() => {
                      if (confirm("Delete this comment?")) deleteMutation.mutate(comment.id);
                    }}
                    className="text-xs text-destructive hover:underline mt-1 ml-2 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="w-3 h-3 inline mr-1" />
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
