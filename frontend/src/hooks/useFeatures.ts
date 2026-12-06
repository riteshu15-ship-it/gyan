import { useQuery } from '@tanstack/react-query';
import api from '@/config/api';

export interface FeatureFlags {
  donations: boolean;
  teams: boolean;
}

/** Everything optional is off until the server says otherwise, so a hidden feature never flashes on screen. */
const ALL_OFF: FeatureFlags = { donations: false, teams: false };

/** Which optional features the server has switched on (FEATURE_DONATIONS, FEATURE_TEAMS). */
export function useFeatures(): { features: FeatureFlags; isLoading: boolean } {
  const { data, isLoading } = useQuery({
    queryKey: ['config', 'features'],
    staleTime: 10 * 60 * 1000,
    queryFn: async (): Promise<FeatureFlags> => {
      const res = await api.get('/config/features');
      const flags = res.data?.data as Partial<FeatureFlags> | undefined;
      return { donations: flags?.donations === true, teams: flags?.teams === true };
    },
  });
  return { features: data ?? ALL_OFF, isLoading };
}
