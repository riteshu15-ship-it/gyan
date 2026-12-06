import { Navigate, Outlet } from 'react-router-dom';
import { useFeatures, type FeatureFlags } from '@/hooks/useFeatures';
import { Skeleton } from '@/components/ui/Skeleton';

/** Layout route: renders its children only while the feature is on, otherwise sends people home. */
export function FeatureRoute({ feature }: { feature: keyof FeatureFlags }) {
  const { features, isLoading } = useFeatures();

  if (isLoading) {
    return (
      <div className="space-y-3" role="status" aria-label="Loading">
        <Skeleton height={32} width="40%" />
        <Skeleton height={120} />
      </div>
    );
  }
  if (!features[feature]) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}
