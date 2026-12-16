import CommentForm from "./CommentForm";
import CommentItem from "./CommentItem";
import { useComments, useCreateComment } from "../../hooks/useComments";

export default function CommentSection({ postId, currentUserId }) {
  const { data: comments = [], isLoading, isError, error } = useComments(postId);
  const createMutation = useCreateComment(postId);

  async function handleAddComment(body) {
    await createMutation.mutateAsync({ body, parentId: null });
  }

  return (
    <section className="mt-6 rounded-lg border border-gray-200 bg-white p-4">
      <h2 className="mb-3 text-base font-bold text-gray-900">Comments</h2>

      {currentUserId ? (
        <CommentForm
          onSubmit={handleAddComment}
          isSubmitting={createMutation.isPending}
        />
      ) : (
        <p className="rounded-md bg-gray-50 p-3 text-sm text-gray-600">
          Log in to leave a comment, reply, vote, or report.
        </p>
      )}

      {isLoading && (
        <div className="mt-4 space-y-3">
          <div className="h-16 animate-pulse rounded bg-gray-100" />
          <div className="h-16 animate-pulse rounded bg-gray-100" />
        </div>
      )}

      {isError && (
        <p className="mt-4 text-sm text-red-600">
          {error?.response?.data?.error?.message || "Failed to load comments."}
        </p>
      )}

      {!isLoading && !isError && comments.length === 0 && (
        <p className="mt-4 text-sm text-gray-500">
          No comments yet. Be the first to comment!
        </p>
      )}

      <div className="mt-2 divide-y divide-gray-100">
        {comments.map((comment) => (
          <CommentItem
            key={comment._id}
            comment={comment}
            postId={postId}
            currentUserId={currentUserId}
          />
        ))}
      </div>
    </section>
  );
}