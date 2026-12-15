import { useState } from "react";

export default function Avatar({
  username,
  avatarUrl,
  large = false,
  compact = false,
}) {
  const [failedUrl, setFailedUrl] = useState("");
  const size = large
    ? "h-[4.75rem] w-[4.75rem] text-3xl"
    : compact
      ? "h-6 w-6 text-xs"
      : "h-8 w-8 text-sm";

  return (
    <span
      aria-hidden="true"
      className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-orange-100 font-semibold uppercase text-orange-900 ${size}`}
    >
      {username?.slice(0, 1)}
      {avatarUrl && failedUrl !== avatarUrl && (
        <img
          src={avatarUrl}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(avatarUrl)}
          className="absolute inset-0 h-full w-full bg-orange-100 object-cover"
        />
      )}
    </span>
  );
}
