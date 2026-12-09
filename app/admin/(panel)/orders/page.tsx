import { redirect } from "next/navigation";

/** Orders list lives on the admin home; keep /admin/orders as a stable entry. */
export default function AdminOrdersIndexPage() {
  redirect("/admin");
}
