import { headers } from "next/headers";

export async function isCmsPreview(): Promise<boolean> {
  return (await headers()).get("x-thruxta-cms") === "1";
}
