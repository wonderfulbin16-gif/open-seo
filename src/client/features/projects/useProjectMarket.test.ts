import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { getProjects } from "@/serverFunctions/projects";
import { projectsQueryOptions } from "./projectQueries";
import { useProjectMarketLookup } from "./useProjectMarket";

vi.mock("@/serverFunctions/projects", () => ({ getProjects: vi.fn() }));

function MarketQueryGate() {
  const { marketReady } = useProjectMarketLookup("project_1");
  return marketReady ? "continue" : "wait";
}

function renderGate(queryClient: QueryClient) {
  return renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client: queryClient },
      createElement(MarketQueryGate),
    ),
  );
}

it("waits only while the market lookup for a paid keyword query is pending", async () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  expect(renderGate(queryClient)).toBe("wait");

  vi.mocked(getProjects).mockRejectedValue(new Error("Projects unavailable"));
  await expect(queryClient.fetchQuery(projectsQueryOptions())).rejects.toThrow(
    "Projects unavailable",
  );
  expect(renderGate(queryClient)).toBe("continue");

  queryClient.setQueryData(projectsQueryOptions().queryKey, []);
  expect(renderGate(queryClient)).toBe("continue");
});
