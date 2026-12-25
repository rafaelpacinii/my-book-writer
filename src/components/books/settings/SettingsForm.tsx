import { BookTypographyFields } from "@/components/shared/BookTypographyFields";
import { BookSectionCard, BookSectionColumns } from "@/components/books/shared/BookSectionPage";
import { SettingsInfoFields } from "./SettingsInfoFields";
import { SettingsCollections } from "./SettingsCollections";
import { SettingsLayoutFields } from "./SettingsLayoutFields";
import { SettingsSummaryCard } from "./SettingsSummaryCard";
import { SettingsDangerZone } from "./SettingsDangerZone";
import { BookGoalField } from "./BookGoalField";
import { SettingsFooter } from "./SettingsFooter";
import type { useBookSettings } from "./useBookSettings";

export function SettingsForm({ settings: s }: { settings: ReturnType<typeof useBookSettings> }) {
  return (
    <div className="flex flex-col gap-6">
      <BookSectionColumns>
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-7">
          <form onSubmit={s.handleSave} aria-busy={s.isSubmitting}>
            <BookSectionCard className="flex flex-col gap-5">
              <SettingsInfoFields
                titleRef={s.titleRef} title={s.title} setTitle={s.setTitle}
                titleError={s.titleError} author={s.author} setAuthor={s.setAuthor} isDirty={s.isDirty}
              />
              <SettingsCollections settings={s} />
              <div className="flex flex-col gap-4 border-t border-border pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-foreground">Formato e diagramação</h2>
                    <p className="text-xs text-muted">Aplicado ao editor paginado, prévia, PDF e DOCX desta obra.</p>
                  </div>
                  <span className="rounded-full bg-surface-elevated px-2.5 py-0.5 text-[11px] font-semibold text-muted">
                    Unidade: dispositivo · layout: obra
                  </span>
                </div>
                <BookTypographyFields
                  formatId={s.formatId} setFormatId={s.setFormatId} formats={s.formats}
                  fontId={s.fontId} setFontId={s.setFontId} fonts={s.fonts}
                />
                <SettingsLayoutFields
                  fontSizeRef={s.layoutRef} fontSize={s.fontSize} setFontSize={s.setFontSize}
                  lineHeight={s.lineHeight} setLineHeight={s.setLineHeight}
                  marginTopMm={s.marginTopMm} setMarginTopMm={s.setMarginTopMm}
                  marginBottomMm={s.marginBottomMm} setMarginBottomMm={s.setMarginBottomMm}
                  marginLeftMm={s.marginLeftMm} setMarginLeftMm={s.setMarginLeftMm}
                  marginRightMm={s.marginRightMm} setMarginRightMm={s.setMarginRightMm}
                />
              </div>
              {s.layoutError && <p role="alert" className="text-sm text-danger">{s.layoutError}</p>}
              <SettingsFooter onCancel={s.handleCancel} isSubmitting={s.isSubmitting} isDirty={s.isDirty} />
            </BookSectionCard>
          </form>
          {s.book && <BookGoalField profileId={s.book.profile_id} bookId={s.book.id} />}
          {s.book && <SettingsDangerZone bookTitle={s.book.title} onDeleteClick={() => s.setIsDeleteModalOpen(true)} />}
        </div>
        <SettingsSummaryCard settings={s} />
      </BookSectionColumns>
    </div>
  );
}
