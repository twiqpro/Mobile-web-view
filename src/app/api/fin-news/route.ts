import { NextResponse } from "next/server";

const DEFAULT_IMAGE =
  "https://www.figma.com/api/mcp/asset/9fd37ec8-be6b-490b-a75e-c909568ecc47";
const NEWS_API_BASE = "http://51.20.2.110:3000/api/news";

type ExternalNewsArticle = {
  _id: string;
  source?: string;
  parsedData?: {
    title?: string | null;
    summary?: string | null;
    image?: string | null;
    publishedAt?: string | null;
  };
};

type ExternalNewsResponse = {
  success?: boolean;
  articles?: ExternalNewsArticle[];
};

function formatDate(input?: string | null) {
  if (!input) {
    return "N/A";
  }
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) {
    return "N/A";
  }
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const source = searchParams.get("source") ?? "ndtv";
    const page = searchParams.get("page") ?? "1";
    const limit = searchParams.get("limit") ?? "5";

    const upstreamUrl = new URL(NEWS_API_BASE);
    upstreamUrl.searchParams.set("source", source);
    upstreamUrl.searchParams.set("page", page);
    upstreamUrl.searchParams.set("limit", limit);

    const response = await fetch(upstreamUrl.toString(), {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      throw new Error(`Upstream API failed with status ${response.status}`);
    }

    const data = (await response.json()) as ExternalNewsResponse;
    const items = (data.articles ?? []).map((article) => ({
      id: article._id,
      title: article.parsedData?.title?.trim() || "Untitled article",
      summary:
        article.parsedData?.summary?.trim() ||
        "Summary is not available for this story.",
      imageUrl: article.parsedData?.image || DEFAULT_IMAGE,
      source: (article.source ?? "unknown").toUpperCase(),
      date: formatDate(article.parsedData?.publishedAt),
    }));

    return NextResponse.json({ items });
  } catch (error) {
    console.error("Failed to fetch fin news", error);
    return NextResponse.json(
      { items: [], error: "Failed to fetch news data" },
      { status: 500 },
    );
  }
}
