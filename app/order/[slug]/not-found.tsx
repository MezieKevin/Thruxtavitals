import { headers } from "next/headers";
import { NotFoundExperience } from "@/components/NotFoundExperience";

export default async function ProductNotFound() {
  const pathname = (await headers()).get("x-thruxta-pathname") || "/order";
  return (
    <NotFoundExperience
      pathname={pathname}
      title="We couldn’t get you here"
      detail="That product isn’t available or the link is off. Go back, open the shop, or try a related product below."
    />
  );
}
