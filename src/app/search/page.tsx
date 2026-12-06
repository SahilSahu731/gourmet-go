import { permanentRedirect } from "next/navigation";

export default async function LegacySearch({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  permanentRedirect(q ? `/recipes?q=${encodeURIComponent(q)}` : "/recipes");
}
