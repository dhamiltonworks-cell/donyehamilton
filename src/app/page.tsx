import { FounderHome } from "@/components/FounderHome";
import { getAllArticles, toArticleSummary } from "@/lib/articles";

export default function Home() {
  const publishedArticles = getAllArticles().map(toArticleSummary);

  return <FounderHome publishedArticles={publishedArticles} />;
}
