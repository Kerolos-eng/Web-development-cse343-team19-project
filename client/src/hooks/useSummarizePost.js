import { useMutation } from "@tanstack/react-query";
import { summarizePost } from "../api/postSummary";

export function useSummarizePost(postId) {
  return useMutation({
    mutationFn: () => summarizePost(postId),
  });
}
