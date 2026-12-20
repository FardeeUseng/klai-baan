import { Suspense } from "react";
import { HomeScreen } from "@/components/home/HomeScreen";
import { HomeFeedSkeleton } from "@/components/ui/PageSkeletons";
import {
  getSingleQueryValue,
  parseAreaParam,
  parseCategoryParam,
  parseFeedModeParam,
  parseOnlyAvailableParam,
} from "@/lib/queryParams";

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const resolved = await searchParams;

  const initialMode = parseFeedModeParam(getSingleQueryValue(resolved.mode));
  const initialArea = parseAreaParam(getSingleQueryValue(resolved.area));
  const initialCategory = parseCategoryParam(getSingleQueryValue(resolved.cat));
  const initialOnlyAvailable = parseOnlyAvailableParam(
    getSingleQueryValue(resolved.avail)
  );
  const initialQuery = getSingleQueryValue(resolved.q) ?? "";

  return (
    <Suspense fallback={<HomeFeedSkeleton />}>
      <HomeScreen
        initialMode={initialMode}
        initialArea={initialArea}
        initialCategory={initialCategory}
        initialOnlyAvailable={initialOnlyAvailable}
        initialQuery={initialQuery}
      />
    </Suspense>
  );
}
