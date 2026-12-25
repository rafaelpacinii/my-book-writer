import { describe, expect, it } from "vitest";
import { extractRelationItems, hasFilledFields, parseEntityTags } from "@/utils/codexDossier";
import type { CodexEntity } from "@/types/codex";
import type { DraftCategory } from "@/types/codexEditing";

const entity = (id: string, name: string, kind: CodexEntity["kind"]): CodexEntity => ({
  id, profile_id: "p1", book_id: null, universe_id: "u1", kind, name,
  summary: null, role: null, status: null, archetype: null, tags_json: "[]",
  position: 0, created_at: "", updated_at: "", deleted_at: null,
});

describe("codexDossier helpers", () => {
  it("parses valid tags safely and falls back on malformed JSON", () => {
    expect(parseEntityTags('["coragem", " ", "magia"]')).toEqual(["coragem", "magia"]);
    expect(parseEntityTags("not-json")).toEqual([]);
  });

  it("detects filled vs empty fields across all six field types", () => {
    const empty: DraftCategory[] = [{
      key: "c1", name: "Geral", fields: [
        { key: "f1", label: "Nome", field_type: "short_text", value: "   ", config: {} },
        { key: "f2", label: "Escala", field_type: "scale", value: 0, config: {} },
        { key: "f3", label: "Tags", field_type: "tags", value: [], config: {} },
        { key: "f4", label: "Doc", field_type: "document", value: null, config: {} },
      ],
    }];
    expect(hasFilledFields(empty)).toBe(false);

    const filledText: DraftCategory[] = [{
      key: "c1", name: "Geral", fields: [
        { key: "f1", label: "Nome", field_type: "short_text", value: "Ayla", config: {} },
      ],
    }];
    expect(hasFilledFields(filledText)).toBe(true);

    const persistedDoc: DraftCategory[] = [{
      key: "c1", name: "Geral", fields: [
        { key: "f4", id: "doc-1", label: "Diário", field_type: "document", value: null, config: {} },
      ],
    }];
    expect(hasFilledFields(persistedDoc)).toBe(true);
  });

  it("derives author-labeled relation items from reference fields without losing missing targets", () => {
    const items: DraftCategory[] = [{
      key: "c1", name: "Relações", fields: [
        { key: "f1", label: "Cidade natal", field_type: "reference", value: ["loc-1", "missing-id"], config: {} },
      ],
    }];
    const derived = extractRelationItems(items, [entity("loc-1", "Porto Norte", "location")]);
    expect(derived).toHaveLength(2);
    expect(derived[0]).toMatchObject({ fieldLabel: "Cidade natal", targetId: "loc-1" });
    expect(derived[0].target?.name).toBe("Porto Norte");
    expect(derived[1]).toMatchObject({ fieldLabel: "Cidade natal", targetId: "missing-id", target: undefined });
  });
});
