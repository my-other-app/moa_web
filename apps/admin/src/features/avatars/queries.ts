"use client";

import { useQuery } from "@tanstack/react-query";

import { staleTimes } from "@moa/app-kit";
import { fetchAvatarCatalogue, fetchAvatars } from "./api";

export function useAvatars() {
  return useQuery({
    queryKey: ["avatars", "list"],
    queryFn: fetchAvatars,
    staleTime: staleTimes.reference,
  });
}

export function useAvatarCatalogue() {
  return useQuery({ queryKey: ["avatars", "catalogue"], queryFn: fetchAvatarCatalogue, staleTime: 60_000 });
}
