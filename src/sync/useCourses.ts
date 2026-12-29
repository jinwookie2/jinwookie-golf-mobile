import { fetchCatalog } from "./catalog";
import type { Course } from "./snapshot";
import { useOnlineData } from "./useOnlineData";

export function useCourses() {
  const { data, status, refresh } = useOnlineData<Course[]>([], (signal) =>
    fetchCatalog(signal),
  );
  return {
    courses: status === "ready" ? data : [],
    failed: status === "failed",
    refresh,
  };
}
