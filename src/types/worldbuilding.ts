export type ChapterPlotStatus = "idea" | "draft" | "revised" | "final";

export interface ChapterPlotMetadata {
  chapter_id: string;
  plot_status: ChapterPlotStatus;
  plot_act: string;
  synopsis: string;
  pov_entity_id: string | null;
  location_entity_id: string | null;
  linked_entity_ids: string[];
  updated_at: string;
}

export interface UpdateChapterPlotInput {
  plot_status: ChapterPlotStatus;
  plot_act: string;
  synopsis: string;
  pov_entity_id: string | null;
  location_entity_id: string | null;
  linked_entity_ids: string[];
}

export interface EntityAppearance {
  book_id: string;
  book_title: string;
  chapter_id: string;
  chapter_title: string;
  chapter_position: number;
  link_role: "pov" | "appearance" | "location";
}

export interface WritingGoalsSummary {
  profile_id: string;
  daily_word_goal: number;
  today_words: number;
  book_id: string | null;
  book_word_goal: number;
  book_total_words: number;
}

export interface UpdateWritingGoalsInput {
  profile_id: string;
  daily_word_goal?: number | null;
  book_id?: string | null;
  book_word_goal?: number | null;
}

export interface TimelineEvent {
  id: string;
  profile_id: string;
  book_id: string | null;
  universe_id: string | null;
  series_id?: string | null;
  origin_book_id?: string | null;
  origin_series_id?: string | null;
  title: string;
  era_label: string;
  description: string;
  event_order: number;
  chapter_id: string | null;
  entity_ids_json: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CreateTimelineEventInput {
  title: string;
  era_label: string;
  description: string;
  chapter_id: string | null;
  entity_ids: string[];
}

export type UpdateTimelineEventInput = CreateTimelineEventInput;

export const PLOT_STATUS_LABELS: Record<ChapterPlotStatus, string> = {
  idea: "Ideia",
  draft: "Rascunho",
  revised: "Revisado",
  final: "Finalizado",
};

export const PLOT_STATUS_ORDER: ChapterPlotStatus[] = ["idea", "draft", "revised", "final"];
