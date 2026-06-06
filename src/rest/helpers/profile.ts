import type { RestClient } from "../client.js";
import type { RawUser } from "../../types/api.js";

export interface ProfilePatch {
  
  username?: string;
  
  discriminator?: string;
  
  avatar?: string | null;
  
  bio?: string;
  
  global_name?: string;
  
  password?: string;
  email?: string;
  new_password?: string;
}

export function patchProfile(
  rest: RestClient,
  patch: ProfilePatch,
): Promise<RawUser> {
  return rest.patch<RawUser>("/users/@me", { body: patch });
}

export interface CustomStatus {
  text?: string;
  emoji_id?: string | null;
  emoji_name?: string | null;
  expires_at?: string | null;
}

export function setCustomStatus(
  rest: RestClient,
  status: CustomStatus | null,
): Promise<unknown> {
  return rest.patch("/users/@me/settings", {
    body: { custom_status: status },
  });
}
