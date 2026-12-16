import { useMemo, useState } from "react";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import { toast, Toaster } from "sonner";
import CommentForm from "./CommentForm";
import CommentItem from "./CommentItem";
import { useComments, useCreateComment } from "../../hooks/useComments";

export default function CommentSection({
  postId,
  currentUserId,
  canModerate = false,
}) {
  const [sortBy, setSortBy] = useState("top");
  const { data: comments = [], isLoading, isError, error } = useComments(postId);
  const createMutation = useCreateComment(postId);
  const [listRef] = useAutoAnimate();

  const sortedComments = useMemo(() => {
    const copy = [...comments];
    if (sortBy === "top") {
      return copy.sort((a, b) => (b.voteScore ?? 0) - (a.voteScore ?? 0));
    }
    if (sortBy === "new") {
      return copy.sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );
    }
    return copy.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  }, [comments, sortBy]);

  async function handleAddComment(body) {
    await createMutation.mutateAsync({ body, parentId: null });
    toast.success("Comment posted");
  }

  return (
    <section className="panel mt-6 p-4">
      <Toaster position="bottom-right" richColors />
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-ink">Comments</h2>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          aria-label="Sort comments"
          className="rounded-md border border-sand bg-white px-2.5 py-1 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
        >
          <option value="top">Sort: Top</option>
          <option value="new">Sort: New</option>
          <option value="old">Sort: Old</option>
        </select>
      </div>

      {currentUserId ? (
        <CommentForm
          onSubmit={handleAddComment}
          isSubmitting={createMutation.isPending}
        />
      ) : (
        <p className="rounded-md bg-cream p-3 text-sm text-muted">
          Log in to leave a comment, reply, vote, or report.
        </p>
      )}

      {isLoading && (
        <div className="mt-4 space-y-3">
          <div className="h-16 animate-pulse rounded bg-cream" />
          <div className="h-16 animate-pulse rounded bg-cream" />
        </div>
      )}

      {isError && (
        <p className="mt-4 text-sm text-red-600">
          {error?.response?.data?.error?.message || "Failed to load comments."}
        </p>
      )}

      {!isLoading && !isError && sortedComments.length === 0 && (
        <p className="mt-4 text-sm text-muted">
          No comments yet. Be the first to comment!
        </p>
      )}

      <div ref={listRef} className="mt-2 divide-y divide-sand">
        {sortedComments.map((comment) => (
          <CommentItem
            key={comment._id}
            comment={comment}
            postId={postId}
            currentUserId={currentUserId}
            canModerate={canModerate}
          />
        ))}
      </div>
    </section>
  );
}