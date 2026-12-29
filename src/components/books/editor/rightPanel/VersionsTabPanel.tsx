import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Maximize2 } from "lucide-react";
import { VersionDrawerBody } from "../versions/VersionDrawerBody";
import { useHistoryAction } from "@/hooks/useHistoryAction";
import { DeleteVersionModal } from "@/components/books/versions/DeleteVersionModal";
import type { useChapterVersions } from "@/hooks/useChapterVersions";
import type { useChapterEditor } from "../useChapterEditor";

interface Props {
  ver: ReturnType<typeof useChapterVersions>;
  ed: ReturnType<typeof useChapterEditor>;
  bookId: string;
  chapterId: string;
  snapshotDraft: string;
  onSnapshotDraftChange: (value: string) => void;
}

export function VersionsTabPanel({ ver, ed, bookId, chapterId, snapshotDraft, onSnapshotDraftChange }: Props) {
  const navigation = useHistoryAction(chapterId);
  const navigate = useNavigate();
  const [versionToDelete, setVersionToDelete] = useState<{ id: string; versionNumber: number } | null>(null);

  const saveFirst = async () => {
    if (!await ed.saveNow()) throw new Error("Não foi possível salvar o rascunho. Tente novamente antes de continuar.");
  };

  const handleSelect = (versionId: string) => {
    void navigation.run(async () => {
      if (!await ed.saveNow()) throw new Error("Salve o rascunho antes de abrir a comparação.");
      void navigate(`/books/versions?bookId=${encodeURIComponent(bookId)}&chapterId=${encodeURIComponent(chapterId)}&versionId=${encodeURIComponent(versionId)}`);
    });
  };

  const handleRequestDelete = (versionId: string) => {
    const target = ver.versions.find((v) => v.id === versionId);
    setVersionToDelete({ id: versionId, versionNumber: target?.version_number ?? 0 });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between border-b border-border px-4 py-2 text-xs text-muted">
        <span>{ver.versions.length} {ver.versions.length === 1 ? "versão" : "versões"}</span>
        <Link to={`/books/versions?bookId=${encodeURIComponent(bookId)}&chapterId=${encodeURIComponent(chapterId)}`}
          className="inline-flex items-center gap-1 rounded px-2 py-1 text-primary hover:bg-surface-hover"
          title="Abrir em tela cheia">
          <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" /><span>Comparar</span>
        </Link>
      </div>
      <VersionDrawerBody isOpen onClose={() => {}} bookId={bookId} chapterId={chapterId}
        versions={ver.versions} trackChanges={ver.trackChanges}
        onToggleTrackChanges={async (enabled) => { await saveFirst(); await ver.handleToggleTrackChanges(enabled); }}
        onCreateSnapshot={async (description) => { await saveFirst(); await ver.handleCreateSnapshot(description); }}
        onDeleteVersion={ver.handleDeleteVersion} onBeforeNavigate={ed.saveNow}
        isLoading={ver.isLoading} error={navigation.error || ver.error} onRetry={ver.refreshVersions}
        snapshotDraft={snapshotDraft} onSnapshotDraftChange={onSnapshotDraftChange}
        onSelect={handleSelect} onDelete={handleRequestDelete} />
      <DeleteVersionModal isOpen={Boolean(versionToDelete)} onClose={() => setVersionToDelete(null)}
        onConfirm={async () => { if (!versionToDelete) return; await ver.handleDeleteVersion(versionToDelete.id); setVersionToDelete(null); }}
        versionNumber={versionToDelete?.versionNumber} />
    </div>
  );
}
