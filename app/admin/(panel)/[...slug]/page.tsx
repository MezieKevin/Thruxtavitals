import { notFound } from "next/navigation";

/** Catch unknown /admin/* paths so the panel not-found (dashboard chrome) renders. */
export default function AdminCatchAll() {
  notFound();
}
