import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createPost } from "../api/posts";

const inputClass =
  "w-full rounded-xl border border-sand bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand";

export default function CreatePostPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [community, setCommunity] = useState(
    searchParams.get("community") ?? ""
  );
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: () => createPost(community.trim(), { title, body }),
    onSuccess: (post) => {
      queryClient.invalidateQueries({
        queryKey: ["community-posts", post.community.name],
      });
      queryClient.invalidateQueries({ queryKey: ["feed"] });
      navigate(`/posts/${post._id}`);
    },
    onError: (err) => {
      setError(
        err.response?.data?.error?.message || "Could not create the post."
      );
    },
  });

  function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!community.trim()) {
      setError("Choose a community.");
      return;
    }
    if (!title.trim()) {
      setError("Title is required.");
      return;
    }
    mutation.mutate();
  }

  return (
    <section className="panel max-w-3xl p-5 sm:p-8">
      <h1 className="page-heading">Create a post</h1>

      {error && (
        <p role="alert" className="notice-error mt-4">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
        <div>
          <label
            htmlFor="post-community"
            className="text-sm font-bold text-ink"
          >
            Community
          </label>
          <div className="mt-1 flex items-center gap-2">
            <span aria-hidden="true" className="text-sm font-bold text-muted">
              r/
            </span>
            <input
              id="post-community"
              className={inputClass}
              value={community}
              onChange={(event) => setCommunity(event.target.value)}
              placeholder="community name"
              maxLength={21}
              autoComplete="off"
            />
          </div>
        </div>

        <div>
          <label htmlFor="post-title" className="text-sm font-bold text-ink">
            Title
          </label>
          <input
            id="post-title"
            className={`${inputClass} mt-1`}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Title"
            maxLength={300}
            autoComplete="off"
          />
          <p className="mt-1 text-right text-xs text-muted">
            {title.length}/300
          </p>
        </div>

        <div>
          <label htmlFor="post-body" className="text-sm font-bold text-ink">
            Text (optional)
          </label>
          <textarea
            id="post-body"
            rows={8}
            className={`${inputClass} mt-1`}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="What are your thoughts?"
            maxLength={40000}
          />
        </div>

        <div className="flex justify-end gap-2">
          <Link
            className="button-secondary"
            to={
              community.trim()
                ? `/r/${encodeURIComponent(community.trim())}`
                : "/"
            }
          >
            Cancel
          </Link>
          <button
            type="submit"
            className="button-primary"
            disabled={mutation.isPending}
          >
            {mutation.isPending ? "Posting…" : "Post"}
          </button>
        </div>
      </form>
    </section>
  );
}
