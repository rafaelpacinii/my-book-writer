import { useResource } from "@/hooks/useResource";
import { codexEntityTypesResource, emptyCodexEntityTypes } from "@/lib/data/codexResources";

export function useCodexEntityTypes(profileId?: string) {
  const resource = useResource(profileId ? codexEntityTypesResource(profileId) : emptyCodexEntityTypes);
  return {
    types: resource.data ?? [],
    isLoading: resource.isLoading,
    error: resource.error,
    refresh: resource.refresh,
  };
}
