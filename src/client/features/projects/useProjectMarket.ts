import { useQuery } from "@tanstack/react-query";
import { projectsQueryOptions } from "@/client/features/projects/projectQueries";
import type { ProjectMarket } from "./types";

export function useProjectMarketLookup(projectId: string) {
  const projectsQuery = useQuery(projectsQueryOptions());
  const market = projectsQuery.data?.find(
    (project) => project.id === projectId,
  );

  // If this lookup settles without a market, paid requests can still use the
  // project market resolved by the server.
  return {
    market,
    marketReady: !projectsQuery.isPending || projectsQuery.isFetched,
  };
}

/** The project's default market, or undefined until the projects query resolves. */
export function useProjectMarket(projectId: string): ProjectMarket | undefined {
  return useProjectMarketLookup(projectId).market;
}
