import { useState } from "react";

export default function CommentForm({
  initialValue = "",
  placeholder = "What are your thoughts?",
  submitLabel = "Comment",
  onSubmit,
  onCancel,
  isSubmitting = false,
}) {
  const [body, setBody] = useState(initialValue);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = body.trim();
    if (!trimmed) {
      setError("Comment cannot be empty");
      return;
    }

    setError("");
    try {
      await onSubmit(trimmed);
      if (!initialValue) {
        setBody("");
      }
    } catch (err) {
      setError(
        err?.response?.data?.error?.message || "Something went wrong"
      );
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={placeholder}
        rows={3}
        className="w-full rounded-md border border-gray-300 bg-white p-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex items-center justify-end gap-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full px-3 py-1 text-xs font-semibold text-gray-600 hover:bg-gray-100"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-full bg-orange-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
        >
          {isSubmitting ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}