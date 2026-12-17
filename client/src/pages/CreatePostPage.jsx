import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { listCommunities } from "../api/communities";
import { createPost } from "../api/posts";
import { useAuth } from "../hooks/useAuth";

const inputClass =
  "w-full rounded-xl border border-sand bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand";

export default function CreatePostPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [community, setCommunity] = useState(
    searchParams.get("community") ?? ""
  );
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");

  const communitiesQuery = useQuery({
    queryKey: ["communities-list", user?._id || "guest"],
    queryFn: ({ signal }) => listCommunities(signal),
  });

  const communities = communitiesQuery.data ?? [];
  const joinedCommunities = communities.filter((item) => item.isMember);
  const otherCommunities = communities.filter((item) => !item.isMember);
  const hasSelectedInList =
    !community || communities.some((item) => item.name === community);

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
          <select
            id="post-community"
            className={`${inputClass} mt-1`}
            value={community}
            onChange={(event) => setCommunity(event.target.value)}
            disabled={communitiesQuery.isPending && !community}
          >
            <option value="">
              {communitiesQuery.isPending
                ? "Loading communities…"
                : "Choose a community"}
            </option>
            {!hasSelectedInList && (
              <option value={community}>r/{community}</option>
            )}
            {joinedCommunities.length > 0 ? (
              <>
                <optgroup label="Your Communities">
                  {joinedCommunities.map((item) => (
                    <option key={item._id} value={item.name}>
                      r/{item.name}
                    </option>
                  ))}
                </optgroup>
                {otherCommunities.length > 0 && (
                  <optgroup label="Other Communities">
                    {otherCommunities.map((item) => (
                      <option key={item._id} value={item.name}>
                        r/{item.name}
                      </option>
                    ))}
                  </optgroup>
                )}
              </>
            ) : (
              communities.map((item) => (
                <option key={item._id} value={item.name}>
                  r/{item.name}
                </option>
              ))
            )}
          </select>

          {communitiesQuery.isError && (
            <p className="mt-1.5 flex items-center gap-2 text-xs text-red-700">
              <span>Couldn&apos;t load communities.</span>
              <button
                type="button"
                className="font-semibold underline"
                onClick={() => communitiesQuery.refetch()}
              >
                Retry
              </button>
            </p>
          )}

          {!communitiesQuery.isPending &&
            !communitiesQuery.isError &&
            communities.length === 0 && (
              <p className="mt-1.5 text-xs text-muted">
                No communities yet.{" "}
                <Link className="text-link" to="/communities/new">
                  Create one first
                </Link>
                .
              </p>
            )}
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
