export interface CodexDocument {
  id: string;
  field_id: string;
  entity_id: string;
  title: string;
  content_json: string;
  content_revision: number;
  track_changes_enabled: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CodexDocumentVersion {
  id: string;
  document_id: string;
  version_number: number;
  title: string;
  content_json: string;
  word_count: number;
  description: string | null;
  created_at: string;
}

export interface CodexDocumentVersionSummary {
  id: string;
  document_id: string;
  version_number: number;
  title: string;
  word_count: number;
  description: string | null;
  created_at: string;
}

export interface SaveCodexDocumentInput {
  expected_revision: number;
  title: string;
  content_json: string;
}
