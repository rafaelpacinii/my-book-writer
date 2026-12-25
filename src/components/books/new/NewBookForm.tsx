import { BookTypographyFields } from "@/components/shared/BookTypographyFields";
import { NewBookCollections } from "@/components/books/new/NewBookCollections";
import { BookInfoFields } from "@/components/books/new/BookInfoFields";
import { LayoutSettingsFields } from "@/components/books/new/LayoutSettingsFields";
import { NewBookSummaryCard } from "@/components/books/new/NewBookSummaryCard";
import { NewBookFooter } from "@/components/books/new/NewBookFooter";
import type { useNewBookForm } from "@/hooks/useNewBookForm";

export function NewBookForm({ form }: { form: ReturnType<typeof useNewBookForm> }) {
  return (
    <form onSubmit={form.handleSubmit} className="flex flex-col gap-6" aria-busy={form.isSubmitting}>
      <fieldset disabled={form.isSubmitting} className="grid min-w-0 grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-5 rounded-xl border border-border bg-surface p-6 lg:col-span-7">
          <BookInfoFields
            titleRef={form.titleRef} title={form.title} setTitle={form.setTitle}
            titleError={form.titleError} author={form.author} setAuthor={form.setAuthor}
          />
          <NewBookCollections form={form} />
          <div className="flex flex-col gap-4 border-t border-border pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-foreground">Formato e diagramação</h2>
                <p className="text-xs text-muted">Margens individuais podem ser ajustadas depois em Configurações do livro.</p>
              </div>
              <span className="rounded-full bg-surface-elevated px-2.5 py-0.5 text-[11px] font-semibold text-muted">
                Unidade: dispositivo · layout: obra
              </span>
            </div>
            <BookTypographyFields
              formatId={form.formatId} setFormatId={form.setFormatId} formats={form.formats}
              fontId={form.fontId} setFontId={form.setFontId} fonts={form.fonts}
            />
            <LayoutSettingsFields
              isOpen={form.layoutOpen} onToggle={() => form.setLayoutOpen((v) => !v)}
              fontSizeRef={form.layoutRef} fontSize={form.fontSize} setFontSize={form.setFontSize}
              lineHeight={form.lineHeight} setLineHeight={form.setLineHeight}
              marginMm={form.marginMm} setMarginMm={form.setMarginMm}
            />
          </div>
          {(form.layoutError || form.submitError) && (
            <p role="alert" className="text-sm text-danger">{form.layoutError || form.submitError}</p>
          )}
        </div>
        <NewBookSummaryCard form={form} />
      </fieldset>
      <NewBookFooter onCancel={form.cancel} isSubmitting={form.isSubmitting} />
    </form>
  );
}
