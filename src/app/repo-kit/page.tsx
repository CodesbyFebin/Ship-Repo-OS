import { RepoKitWorkspace } from "./workspace";
import "../nova.css";

export default async function RepoKitPage({ searchParams }: { searchParams: Promise<{ repo?: string | string[] }> }) {
  const { repo } = await searchParams;
  return <RepoKitWorkspace initialRepo={typeof repo === "string" ? repo.slice(0, 180) : ""} />;
}
