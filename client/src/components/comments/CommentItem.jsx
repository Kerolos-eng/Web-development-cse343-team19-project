import { useState } from "react";
import CommentForm from "./CommentForm";
import {
  useCreateComment,
  useDeleteComment,
  useReportComment,
  useUpdateComment,
  useVoteComment,
} from "../../hooks/useComments";

const MAX_DEPTH = 5;

export default function CommentItem({
  comment,
  postId,
  currentUserId,
  depth = 0,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [showAllDepth, setShowAllDepth] = useState(false);
  const [isReplying, setIsReplying] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isReporting, setIsReporting] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportStatus, setReportStatus] = useState("");

  const createMutation = useCreateComment(postId);
  const updateMutation = useUpdateComment(postId);
  const deleteMutation = useDeleteComment(postId);
  const voteMutation = useVoteComment(postId);
  const reportMutation = useReportComment(postId);

  const authorId =
    typeof comment.authorId === "object" && comment.authorId !== null
      ? comment.authorId._id
      : comment.authorId;

  const authorName =
    typeof comment.authorId === "object" && comment.authorId !== null
      ? `u/${comment.authorId.username}`
      : "u/user";

  const isOwner = Boolean(currentUserId && authorId === currentUserId);
  const isActive = comment.status === "active";

  const hasUpvoted = Boolean(
    currentUserId && comment.upvotes?.includes(currentUserId)
  );
  const hasDownvoted = Boolean(
    currentUserId && comment.downvotes?.includes(currentUserId)
  );

  async function handleReply(body) {
    await createMutation.mutateAsync({ body, parentId: comment._id });
    setIsReplying(false);
  }

  async function handleEdit(body) {
    await updateMutation.mutateAsync({ commentId: comment._id, body });
    setIsEditing(false);
  }

  async function handleDelete() {
    if (!window.confirm("Delete this comment?")) return;
    await deleteMutation.mutateAsync(comment._id);
  }

  function handleVote(targetValue) {
    const isSame =
      (targetValue === 1 && hasUpvoted) ||
      (targetValue === -1 && hasDownvoted);
    voteMutation.mutate({
      commentId: comment._id,
      value: isSame ? 0 : targetValue,
    });
  }

  async function handleReportSubmit(e) {
    e.preventDefault();
    if (!reportReason.trim()) return;
    setReportStatus("");
    try {
      await reportMutation.mutateAsync({
        commentId: comment._id,
        reason: reportReason.trim(),
      });
      setReportStatus("Reported. Thank you.");
      setReportReason("");
      setIsReporting(false);
    } catch (err) {
      setReportStatus(
        err?.response?.data?.error?.message || "Could not submit report"
      );
    }
  }

  return (
    <div className={depth > 0 ? "mt-3 border-l-2 border-gray-200 pl-3" : "mt-4"}>
      <div className="flex items-center gap-2 text-xs text-gray-500">
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="font-mono text-gray-400 hover:text-gray-700"
          title={collapsed ? "Expand thread" : "Collapse thread"}
        >
          {collapsed ? "[+]" : "[-]"}
        </button>
        <span className="font-semibold text-gray-800">
          {isActive ? authorName : "[deleted]"}
        </span>
        {comment.isEdited && isActive && (
          <span className="italic text-gray-400">(edited)</span>
        )}
        <span>•</span>
        <span>{new Date(comment.createdAt).toLocaleDateString()}</span>
      </div>

      {!collapsed && (
        <div className="mt-1.5">
          {isEditing ? (
            <CommentForm
              initialValue={comment.body}
              submitLabel="Save"
              onSubmit={handleEdit}
              onCancel={() => setIsEditing(false)}
              isSubmitting={updateMutation.isPending}
            />
          ) : (
            <p
              className={`whitespace-pre-wrap text-sm ${
                isActive ? "text-gray-900" : "italic text-gray-400"
              }`}
            >
              {comment.body}
            </p>
          )}

          {isActive && !isEditing && (
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs font-semibold text-gray-500">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleVote(1)}
                  className={`rounded px-1.5 py-0.5 hover:bg-gray-100 ${
                    hasUpvoted ? "text-orange-600" : ""
                  }`}
                >
                  ▲
                </button>
                <span className="min-w-[1.25rem] text-center text-gray-700">
                  {comment.voteScore ?? 0}
                </span>
                <button
                  type="button"
                  onClick={() => handleVote(-1)}
                  className={`rounded px-1.5 py-0.5 hover:bg-gray-100 ${
                    hasDownvoted ? "text-blue-600" : ""
                  }`}
                >
                  ▼
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsReplying((r) => !r)}
                className="hover:text-gray-800"
              >
                Reply
              </button>

              {isOwner && (
                <>
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="hover:text-gray-800"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="text-red-500 hover:text-red-700"
                  >
                    Delete
                  </button>
                </>
              )}

              {!isOwner && (
                <button
                  type="button"
                  onClick={() => setIsReporting((r) => !r)}
                  className="hover:text-gray-800"
                >
                  Report
                </button>
              )}
            </div>
          )}

          {reportStatus && (
            <p className="mt-1 text-xs text-gray-600">{reportStatus}</p>
          )}

          {isReporting && (
            <form
              onSubmit={handleReportSubmit}
              className="mt-2 flex items-center gap-2"
            >
              <input
                type="text"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Reason for reporting (min 3 chars)"
                className="flex-1 rounded border border-gray-300 px-2 py-1 text-xs focus:border-orange-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={reportMutation.isPending}
                className="rounded bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700"
              >
                Submit
              </button>
              <button
                type="button"
                onClick={() => setIsReporting(false)}
                className="text-xs text-gray-500 hover:text-gray-700"
              >
                Cancel
              </button>
            </form>
          )}

          {isReplying && (
            <div className="mt-2">
              <CommentForm
                placeholder="Write a reply..."
                submitLabel="Reply"
                onSubmit={handleReply}
                onCancel={() => setIsReplying(false)}
                isSubmitting={createMutation.isPending}
              />
            </div>
          )}

          {comment.replies?.length > 0 && (
            <div>
              {depth >= MAX_DEPTH && !showAllDepth ? (
                <button
                  type="button"
                  onClick={() => setShowAllDepth(true)}
                  className="mt-2 text-xs font-semibold text-orange-600 hover:underline"
                >
                  Continue this thread ({comment.replies.length}) →
                </button>
              ) : (
                comment.replies.map((reply) => (
                  <CommentItem
                    key={reply._id}
                    comment={reply}
                    postId={postId}
                    currentUserId={currentUserId}
                    depth={depth + 1}
                  />
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}