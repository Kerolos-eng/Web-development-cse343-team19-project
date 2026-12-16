import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import api from "../api/axios";
import { useAuth } from "../hooks/useAuth";
import { useSummarizePost } from "../hooks/useSummarizePost";
import SummarizeButton from "../components/ai/SummarizeButton";
import SummaryLoader from "../components/ai/SummaryLoader";
import SummaryCard from "../components/ai/SummaryCard";

// Clearly marked mock post used until Member 3's GET /api/posts/:id is merged
const MOCK_POST = {
  _id: "demo",
  communityName: "webdev",
  authorUsername: "alex_dev",
  title: "Why we split our MERN backend into route, controller, service, and model layers",
  body: [
    "When our team started building Threadline, putting database queries directly inside Express route handlers quickly became messy and hard to test.",
    "By separating HTTP parsing (controllers), business rules (services), and Mongoose schemas (models), each member can unit-test their slice independently.",
    "For example, our AI summary endpoint validates the post ID with Zod, enforces per-user rate limits in middleware, deduplicates concurrent requests in the service layer, and caches the result on the post document.",
  ].join("\n\n"),
  score: 42,
  commentCount: 7,
  createdAt: "2026-12-15T12:00:00.000Z",
  summary: null,
};

const DEMO_SUMMARY_TEXT = [
  "- Separating Express into routes, controllers, services, and models keeps each layer testable.",
  "- Controllers handle HTTP input/output while services own business rules and deduplication.",
  "- The AI summary feature caches results on the post document and rate-limits per user.",
].join("\n");

export default function PostPage() {
  const { id = "demo" } = useParams();
  const { user } = useAuth();
  const isDemo = id === "demo";

  const [demoLoading, setDemoLoading] = useState(false);
  const [demoResult, setDemoResult] = useState(null);

  const postQuery = useQuery({
    queryKey: ["post", id],
    queryFn: async () => {
      const { data } = await api.get(`/posts/${id}`);
      return data.post || data;
    },
    enabled: !isDemo,
    retry: false,
  });

  const summarizeMutation = useSummarizePost(id);

  const isMockFallback = isDemo || postQuery.isError;
  const post = isDemo
    ? MOCK_POST
    : postQuery.data || (postQuery.isError ? MOCK_POST : null);

  const activeSummary = isDemo
    ? demoResult?.summary
    : summarizeMutation.data?.summary || post?.summary;
  const isCached = isDemo
    ? Boolean(demoResult?.cached)
    : Boolean(summarizeMutation.data?.cached ?? post?.summary?.text);
  const isSummarizing = isDemo ? demoLoading : summarizeMutation.isPending;

  function handleSummarize() {
    if (isDemo) {
      if (demoResult) return;
      setDemoLoading(true);
      setTimeout(() => {
        setDemoResult({
          summary: {
            text: DEMO_SUMMARY_TEXT,
            generatedAt: new Date().toISOString(),
          },
          cached: false,
        });
        setDemoLoading(false);
      }, 1200);
      return;
    }

    summarizeMutation.mutate();
  }

  if (!isDemo && postQuery.isLoading) {
    return (
      <section className="panel max-w-3xl p-6">
        <p className="text-sm text-muted">Loading post...</p>
      </section>
    );
  }

  const apiError = summarizeMutation.error?.response?.data?.error?.message;

  return (
    <article className="panel max-w-3xl p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-ink">
            r/{post.communityName || "community"}
          </span>
          <span>•</span>
          <span>Posted by u/{post.authorUsername || "member"}</span>
        </div>
        {isMockFallback && (
          <span className="rounded-full border border-sand bg-cream px-2.5 py-0.5 text-[11px] font-medium text-muted">
            Mock Post Preview
          </span>
        )}
      </div>

      <h1 className="mt-3 text-xl font-bold tracking-tight sm:text-2xl">
        {post.title}
      </h1>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {isDemo || user ? (
          <SummarizeButton
            onClick={handleSummarize}
            isLoading={isSummarizing}
            hasSummary={Boolean(activeSummary?.text)}
          />
        ) : (
          <Link className="button-secondary" to="/login">
            Log in to summarize
          </Link>
        )}
        <span className="text-xs text-muted">
          Score: {post.score ?? 0} · Comments: {post.commentCount ?? 0}
        </span>
      </div>

      {isSummarizing && <SummaryLoader />}

      {apiError && (
        <p role="alert" className="notice-error mt-4">
          {apiError}
        </p>
      )}

      {!isSummarizing && activeSummary?.text && (
        <SummaryCard summary={activeSummary} cached={isCached} />
      )}

      <div className="mt-5 space-y-3 whitespace-pre-line text-sm leading-relaxed sm:text-base">
        {post.body}
      </div>
    </article>
  );
}
