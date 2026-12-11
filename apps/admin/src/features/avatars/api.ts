import { api } from "@moa/app-kit";
import { avatarCatalogueSchema, avatarListSchema, type AppAvatar } from "./schemas";

export async function fetchAvatars(): Promise<AppAvatar[]> {
  const raw = await api.get<unknown>("/api/v1/user/avatar/list");
  return avatarListSchema.parse(raw);
}

/** AV1: every avatar, hidden ones too (proposed `include_hidden`; today's server ignores it and has none hidden). */
export async function fetchAvatarCatalogue() {
  const raw = await api.get<unknown>("/api/v1/user/avatar/list?include_hidden=true");
  return avatarCatalogueSchema.parse(raw);
}
