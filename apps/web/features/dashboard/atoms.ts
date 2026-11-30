import type { Doc } from "@workspace/backend/types";
import { atomWithStorage } from "jotai/utils";
import { STATUS_FILTER_KEY } from "./constants";

export const statusFilterAtom = atomWithStorage<
	Doc<"conversations">["status"] | "all"
>(STATUS_FILTER_KEY, "all");
