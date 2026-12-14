import { headers } from "next/headers";
import { NotFoundExperience } from "@/components/NotFoundExperience";

export default async function NotFound() {
  const pathname = (await headers()).get("x-thruxta-pathname") || "/";
  return <NotFoundExperience pathname={pathname} />;
}
