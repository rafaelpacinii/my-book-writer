import { CodexImpactDialog } from "@/components/codex/CodexImpactDialog";
import React from "react";
import { Link } from "react-router";
import { BookSectionPage } from "@/components/books/shared/BookSectionPage";
import { Skeleton } from "@/components/ui/Skeleton";
import { SettingsHeader } from "./SettingsHeader";
import { SettingsForm } from "./SettingsForm";
import { DeleteBookModal } from "./DeleteBookModal";
import { DiscardChangesModal } from "./DiscardChangesModal";
import { useBookSettings } from "./useBookSettings";

interface Props {
  bookId: string;
}

export function Main({ bookId }: Props) {
  const s = useBookSettings(bookId);

  if (s.isLoading && !s.book) {
    return (
      <BookSectionPage>
        <div className="pb-16 flex flex-col gap-6">
          <Skeleton className="h-6 w-24 rounded-md" />
          <Skeleton className="h-10 w-80 rounded-md" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      </BookSectionPage>
    );
  }

  if (!s.book) {
    return (
      <BookSectionPage>
        <div className="pb-16 p-8 text-center bg-surface border border-border rounded-xl">
          <h2 className="font-serif text-2xl font-normal text-foreground">Livro não encontrado</h2>
          <Link to="/library" className="text-sm font-bold text-primary mt-4 inline-block hover:underline">
            Voltar para a biblioteca
          </Link>
        </div>
      </BookSectionPage>
    );
  }

  return (
    <BookSectionPage>
      <CodexImpactDialog pending={s.impact.pending} />
      <SettingsHeader />
      <SettingsForm settings={s} />

      <DeleteBookModal
        isOpen={s.isDeleteModalOpen}
        onClose={() => s.setIsDeleteModalOpen(false)}
        onConfirm={s.handleConfirmDelete}
        bookTitle={s.book.title}
        isDeleting={s.isDeleting}
        error={s.deleteError}
      />
      <DiscardChangesModal
        isOpen={s.isDiscardModalOpen}
        onClose={s.closeDiscardModal}
        onDiscard={s.handleConfirmDiscard}
      />
    </BookSectionPage>
  );
}
