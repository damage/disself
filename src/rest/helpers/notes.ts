import type { RestClient } from "../client.js";

export function getNote(
  rest: RestClient,
  userId: string,
): Promise<{ note: string; note_user_id: string; user_id: string }> {
  return rest.get(`/users/@me/notes/${userId}`);
}

export function setNote(
  rest: RestClient,
  userId: string,
  note: string,
): Promise<void> {
  return rest.put<void>(`/users/@me/notes/${userId}`, {
    body: { note },
  });
}
