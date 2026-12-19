// Placement utility functions — ported from major MERN project

export function formatLpa(value: number | null | undefined): string {
  const n = Number(value || 0);
  return `${n.toFixed(n >= 10 ? 0 : 1)} LPA`;
}

function getMedian(values: number[]): number {
  const cleaned = values.map(Number).filter(Number.isFinite).sort((a, b) => a - b);
  if (!cleaned.length) return 0;
  const mid = Math.floor(cleaned.length / 2);
  return cleaned.length % 2 === 0 ? (cleaned[mid - 1] + cleaned[mid]) / 2 : cleaned[mid];
}

export interface PlacementRow {
  branch: string;
  totalStudents: number;
  studentsPlaced: number;
  highestPackage: number;
  averagePackage: number;
  lowestPackage?: number;
  placementPercentage: number;
}

export interface YearlyPlacement {
  year: number;
  placements: PlacementRow[];
}

export interface YearSummary {
  year: number;
  totalStudents: number;
  studentsPlaced: number;
  highestPackage: number;
  averagePackage: number;
  medianPackage: number;
  placementRate: number;
  highestPlacementPercentage: number;
  branchCount: number;
  topBranch: { branch: string; placementPercentage: number } | null;
}

export function summarizePlacementYear(yearData: YearlyPlacement): YearSummary | null {
  if (!yearData?.placements?.length) return null;

  const summary = yearData.placements.reduce(
    (acc, row) => {
      const total = Number(row.totalStudents || 0);
      const placed = Number(row.studentsPlaced || 0);
      const highest = Number(row.highestPackage || 0);
      const avg = Number(row.averagePackage || 0);
      const pct = Number(row.placementPercentage || 0);

      acc.totalStudents += total;
      acc.studentsPlaced += placed;
      acc.weightedAverage += avg * Math.max(total, 1);
      acc.weightedAverageBase += Math.max(total, 1);
      acc.highestPackage = Math.max(acc.highestPackage, highest);
      acc.highestPlacementPercentage = Math.max(acc.highestPlacementPercentage, pct);
      acc.branchAveragePackages.push(avg);

      if (!acc.topBranch || pct > acc.topBranch.placementPercentage) {
        acc.topBranch = { branch: row.branch, placementPercentage: pct };
      }
      return acc;
    },
    {
      totalStudents: 0, studentsPlaced: 0, highestPackage: 0,
      highestPlacementPercentage: 0, weightedAverage: 0,
      weightedAverageBase: 0, branchAveragePackages: [] as number[],
      topBranch: null as { branch: string; placementPercentage: number } | null,
    }
  );

  const placementRate = summary.totalStudents
    ? (summary.studentsPlaced / summary.totalStudents) * 100 : 0;

  return {
    year: yearData.year,
    totalStudents: summary.totalStudents,
    studentsPlaced: summary.studentsPlaced,
    highestPackage: summary.highestPackage,
    averagePackage: summary.weightedAverageBase
      ? summary.weightedAverage / summary.weightedAverageBase : 0,
    medianPackage: getMedian(summary.branchAveragePackages),
    placementRate,
    highestPlacementPercentage: summary.highestPlacementPercentage,
    branchCount: yearData.placements.length,
    topBranch: summary.topBranch,
  };
}

export function summarizeAllYears(yearlyPlacements: YearlyPlacement[]): YearSummary[] {
  return [...yearlyPlacements]
    .map(summarizePlacementYear)
    .filter((s): s is YearSummary => s !== null)
    .sort((a, b) => b.year - a.year);
}

export interface PlacementCollectionItem {
  _id?: string;
  college?: {
    name?: string;
    logo?: { url?: string };
  };
  yearlyPlacements?: YearlyPlacement[];
}

export interface PlacementCollectionSummary {
  id?: string;
  collegeName: string;
  logoUrl: string;
  year: number;
  highestPackage: number;
  averagePackage: number;
  medianPackage: number;
  placementRate: number;
  highestPlacementPercentage: number;
  topBranch: { branch: string; placementPercentage: number } | null;
}

export function summarizePlacementCollection(
  placements: PlacementCollectionItem[]
): PlacementCollectionSummary[] {
  return placements
    .map((placement) => {
      const latestYear = [...(placement.yearlyPlacements || [])].sort(
        (a, b) => b.year - a.year
      )[0];
      if (!latestYear) return null;
      const summary = summarizePlacementYear(latestYear);
      if (!summary || !placement.college?.name) return null;
      return {
        id: placement._id,
        collegeName: placement.college.name,
        logoUrl: placement.college.logo?.url || "",
        year: summary.year,
        highestPackage: summary.highestPackage,
        averagePackage: summary.averagePackage,
        medianPackage: summary.medianPackage,
        placementRate: summary.placementRate,
        highestPlacementPercentage: summary.highestPlacementPercentage,
        topBranch: summary.topBranch,
      };
    })
    .filter((item): item is PlacementCollectionSummary => item !== null)
    .sort((a, b) =>
      b.highestPackage !== a.highestPackage
        ? b.highestPackage - a.highestPackage
        : b.placementRate - a.placementRate
    );
}
