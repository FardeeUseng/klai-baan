import { Suspense } from "react";

import { HomeScreen } from "@/components/home/HomeScreen";
import { HomeFeedSkeleton } from "@/components/ui/PageSkeletons";

import {
  getJoinedQueryValue,
  getSingleQueryValue,
  parseAreaListParam,
  parseCategoryListParam,
  parseFeedModeParam,
  parseOnlyAvailableParam,
} from "@/lib/queryParams";

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const resolved = await searchParams;

  const initialMode = parseFeedModeParam(getSingleQueryValue(resolved.mode));
  const initialAreas = parseAreaListParam(getJoinedQueryValue(resolved.area));
  const initialCategories = parseCategoryListParam(
    getJoinedQueryValue(resolved.cat),
  );
  const initialOnlyAvailable = parseOnlyAvailableParam(
    getSingleQueryValue(resolved.avail),
  );
  const initialQuery = getSingleQueryValue(resolved.q) ?? "";

  return (
    <Suspense fallback={<HomeFeedSkeleton />}>
      <HomeScreen
        initialMode={initialMode}
        initialAreas={initialAreas}
        initialCategories={initialCategories}
        initialOnlyAvailable={initialOnlyAvailable}
        initialQuery={initialQuery}
      />
    </Suspense>
  );
}
