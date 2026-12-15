import api from "./axios";

const profilePath = (username) => `/users/${encodeURIComponent(username)}`;

export async function getProfile(username, signal) {
  return (await api.get(profilePath(username), { signal, skipAuth: true })).data
    .user;
}

export async function getActivity(username, tab, cursor, signal) {
  const path = `${profilePath(username)}/${tab}`;
  return (await api.get(path, { params: { cursor }, signal, skipAuth: true }))
    .data;
}

export async function updateProfile(fields) {
  return (await api.patch("/users/me", fields)).data.user;
}
