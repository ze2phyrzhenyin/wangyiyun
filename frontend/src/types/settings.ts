import type { CommentRequestType, MixedSortBy } from "./comment";
import type { ExportFormat } from "./comment";
import type { VersionStrategy } from "./song";

export type ThemeSetting = "system" | "light" | "dark";

export interface FrontendSettings {
  theme: ThemeSetting;
  defaultVersionStrategy: Exclude<VersionStrategy, "different_artist">;
  showDifferentArtistVersions: boolean;
  defaultSortBy: MixedSortBy;
  defaultCommentType: CommentRequestType;
  defaultPageSize: number;
  pageSizeOptions: number[];
  allowCustomPageSize: boolean;
  autoSelectRecommendedVersion: boolean;
  compactMode: boolean;
  menuBarMode: boolean;
  sidebarCollapsed: boolean;
  exportDefaultFormat: ExportFormat;
}

export const defaultFrontendSettings: FrontendSettings = {
  theme: "dark",
  defaultVersionStrategy: "same_artist",
  showDifferentArtistVersions: false,
  defaultSortBy: "smart",
  defaultCommentType: "mixed",
  defaultPageSize: 50,
  pageSizeOptions: [20, 50, 100, 200],
  allowCustomPageSize: true,
  autoSelectRecommendedVersion: false,
  compactMode: true,
  menuBarMode: true,
  sidebarCollapsed: false,
  exportDefaultFormat: "csv",
};
