import api from "./axios";

function authHeaders() {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function fetchComments(postId) {
  const { data } = await api.get(`/posts/${postId}/comments`);
  return data.comments;
}

export async function createComment({ postId, body, parentId = null }) {
  const { data } = await api.post(
    `/posts/${postId}/comments`,
    { body, parentId },
    { headers: authHeaders() }
  );
  return data.comment;
}

export async function updateComment({ commentId, body }) {
  const { data } = await api.patch(
    `/comments/${commentId}`,
    { body },
    { headers: authHeaders() }
  );
  return data.comment;
}

export async function deleteComment(commentId) {
  const { data } = await api.delete(`/comments/${commentId}`, {
    headers: authHeaders(),
  });
  return data;
}

export async function voteComment({ commentId, value }) {
  const { data } = await api.post(
    `/comments/${commentId}/vote`,
    { value },
    { headers: authHeaders() }
  );
  return data;
}

export async function reportComment({ commentId, reason }) {
  const { data } = await api.post(
    `/comments/${commentId}/report`,
    { reason },
    { headers: authHeaders() }
  );
  return data;
}