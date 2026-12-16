import { Fragment, useEffect, useId, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { searchAll } from "../api/search";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import Avatar from "./Avatar";

const PREVIEW_LIMIT = 4;
const POST_PREVIEW_LIMIT = 3;
const numberFormat = new Intl.NumberFormat();
const groupTitles = {
  communities: "Communities",
  profiles: "Profiles",
  posts: "Posts",
};

export default function SearchBox() {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const id = useId();
  const root = useRef(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const query = text.trim();
  const term = useDebouncedValue(query);
  const settled = term === query;

  const { data, isFetching, isError } = useQuery({
    queryKey: ["search", term, "all"],
    queryFn: ({ signal }) => searchAll(term, undefined, signal),
    enabled: open && term.length > 0,
    staleTime: 30_000,
    retry: false,
  });

  const options = useMemo(() => {
    const results =
      settled && data ? data : { communities: [], users: [], posts: [] };
    return [
      {
        group: "search",
        key: "search",
        to: `/search?q=${encodeURIComponent(query)}`,
        title: `Search for “${query}”`,
      },
      ...results.communities.slice(0, PREVIEW_LIMIT).map((community) => ({
        group: "communities",
        key: `c-${community._id}`,
        to: `/r/${encodeURIComponent(community.name)}`,
        title: `r/${community.name}`,
        detail: `${numberFormat.format(community.memberCount)} ${
          community.memberCount === 1 ? "member" : "members"
        }`,
        avatarName: community.name,
      })),
      ...results.users.slice(0, PREVIEW_LIMIT).map((user) => ({
        group: "profiles",
        key: `u-${user._id}`,
        to: `/user/${encodeURIComponent(user.username)}`,
        title: `u/${user.username}`,
        avatarName: user.username,
        avatarUrl: user.avatarUrl,
      })),
      ...(results.posts ?? []).slice(0, POST_PREVIEW_LIMIT).map((post) => ({
        group: "posts",
        key: `p-${post._id}`,
        to: `/r/${encodeURIComponent(post.communityName ?? "unknown")}/comments/${post._id}`,
        title: post.title,
        detail: `${post.communityName ? `r/${post.communityName}` : "Unknown community"} · ${numberFormat.format(post.score)} ${
          post.score === 1 ? "point" : "points"
        }`,
      })),
    ];
  }, [data, settled, query]);

  const hasResults = options.length > 1;
  const status =
    !settled || (isFetching && !data)
      ? "Searching…"
      : isError
        ? "Search is unavailable right now."
        : hasResults
          ? null
          : "No results found.";
  const showList = open && query.length > 0;

  useEffect(() => {
    setOpen(false);
    setActive(-1);
  }, [pathname]);

  // On the results page, keep the searched text in the box.
  useEffect(() => {
    if (pathname === "/search") {
      setText(new URLSearchParams(search).get("q") ?? "");
    }
  }, [pathname, search]);

  useEffect(() => {
    function closeOutside(event) {
      if (root.current && !root.current.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);

  function go(to) {
    setOpen(false);
    setActive(-1);
    navigate(to);
  }

  function onChange(event) {
    setText(event.target.value);
    setActive(-1);
    setOpen(true);
  }

  function onKeyDown(event) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActive((index) => Math.min(index + 1, options.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, -1));
    } else if (event.key === "Escape") {
      setOpen(false);
      setActive(-1);
    }
  }

  function onSubmit(event) {
    event.preventDefault();
    if (!query) return;
    go(options[active]?.to ?? `/search?q=${encodeURIComponent(query)}`);
  }

  return (
    <form
      ref={root}
      role="search"
      onSubmit={onSubmit}
      className="relative min-w-0 max-w-xl flex-1"
    >
      <label htmlFor={`${id}-input`} className="sr-only">
        Search Threadline
      </label>
      <input
        id={`${id}-input`}
        type="search"
        role="combobox"
        aria-expanded={showList}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
        autoComplete="off"
        maxLength={50}
        placeholder="Search Threadline"
        value={text}
        onChange={onChange}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        className="field min-h-10 rounded-full py-2 pl-10 pr-4 text-sm"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg text-muted"
      >
        ⌕
      </span>
      {showList && (
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label="Search suggestions"
          className="absolute left-0 right-0 top-full z-40 mt-2 max-h-[70dvh] overflow-y-auto rounded-xl border border-sand bg-white p-2 shadow-lg max-sm:fixed max-sm:left-2 max-sm:right-2 max-sm:top-[3.75rem] max-sm:mt-0"
        >
          {status && (
            <li role="presentation" className="px-3 py-2 text-sm text-muted">
              {status}
            </li>
          )}
          {options.map((option, index) => (
            <Fragment key={option.key}>
              {groupTitles[option.group] &&
                options[index - 1]?.group !== option.group && (
                  <li
                    role="presentation"
                    className="px-3 pb-1 pt-2 text-xs font-bold uppercase tracking-wide text-muted"
                  >
                    {groupTitles[option.group]}
                  </li>
                )}
              <li
                id={`${id}-${index}`}
                role="option"
                aria-selected={index === active}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => go(option.to)}
                className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-cream ${
                  index === active ? "bg-cream" : ""
                }`}
              >
                {option.avatarName && (
                  <Avatar
                    username={option.avatarName}
                    avatarUrl={option.avatarUrl}
                  />
                )}
                <span className="min-w-0">
                  <span className="block truncate font-semibold">
                    {option.title}
                  </span>
                  {option.detail && (
                    <span className="block text-xs text-muted">
                      {option.detail}
                    </span>
                  )}
                </span>
              </li>
              {option.group === "search" && hasResults && (
                <li role="presentation" className="my-1 border-t border-sand" />
              )}
            </Fragment>
          ))}
        </ul>
      )}
    </form>
  );
}
