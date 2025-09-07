import { task } from "@trigger.dev/sdk/v3";
import { Exa } from "exa-js";

export type SearchResult = {
  title: string;
  url: string;
  content: string;
};

export const searchWebTask = task({
  id: "search-web",
  run: async (payload: { query: string; numResults?: number }) => {
    const apiKey = process.env.EXASEARCH_API_KEY;
    if (!apiKey) {
      throw new Error("EXASEARCH_API_KEY environment variable is required");
    }

    const exa = new Exa(apiKey);
    const { results } = await exa.searchAndContents(payload.query, {
      numResults: payload.numResults ?? 2,
      livecrawl: "always",
    });

    if (!results || results.length === 0) {
      return { results: [] as SearchResult[] };
    }

    const mapped: SearchResult[] = results.map((r) => ({
      title: r.title ?? "",
      url: r.url,
      content: r.text,
    }));

    return { results: mapped };
  },
}); 