import type { RestClient } from "../client.js";
import type { RawChannel, RawUser } from "../../types/api.js";

export type RelationshipType = 1 | 2 | 3 | 4; 

export interface RawRelationship {
  id: string;
  type: RelationshipType;
  nickname: string | null;
  user: RawUser;
}

export function listRelationships(
  rest: RestClient,
): Promise<RawRelationship[]> {
  return rest.get<RawRelationship[]>("/users/@me/relationships");
}

export function addFriend(rest: RestClient, userId: string): Promise<void> {
  return rest.put<void>(`/users/@me/relationships/${userId}`, {
    body: { type: 1 },
  });
}

export function blockUser(rest: RestClient, userId: string): Promise<void> {
  return rest.put<void>(`/users/@me/relationships/${userId}`, {
    body: { type: 2 },
  });
}

export function removeRelationship(
  rest: RestClient,
  userId: string,
): Promise<void> {
  return rest.delete<void>(`/users/@me/relationships/${userId}`);
}

export function ensureDm(
  rest: RestClient,
  userId: string,
): Promise<RawChannel> {
  return rest.post<RawChannel>("/users/@me/channels", {
    body: { recipients: [userId] },
  });
}
