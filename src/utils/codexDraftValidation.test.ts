import { describe, expect, it } from "vitest";
import {
  analyzeTemplateSwitch,
  emptyDraftPayload,
  validateCodexDraft,
} from "./codexDraftValidation";

describe("codexDraftValidation (C04)", () => {
  it("rejects whitespace-only text, empty tags, empty documents, and accepts scale 0", () => {
    const payload = {
      ...emptyDraftPayload(),
      name: "   ",
      categories: [
        {
          key: "c1",
          name: "Dados",
          fields: [
            { key: "f1", label: "Alcunha", field_type: "short_text" as const, value: "   ", config: {} },
            { key: "f2", label: "Tags", field_type: "tags" as const, value: [], config: {} },
            { key: "f3", label: "Liderança", field_type: "scale" as const, value: 0, config: {} },
            {
              key: "f4",
              label: "Crônica",
              field_type: "document" as const,
              value: { type: "doc", content: [] },
              config: {},
              document_html: "<p>   </p>",
            },
            { key: "f5", label: "Vínculos", field_type: "reference" as const, value: [], config: {} },
          ],
        },
      ],
    };
    const errors = validateCodexDraft(payload);
    expect(errors.map((e) => e.field_key)).toEqual(["name", "f1", "f2", "f4"]);
  });

  it("previews kept vs discarded values when switching templates", () => {
    const current = [
      {
        key: "c1",
        name: "Dados",
        fields: [
          { key: "a", label: "Biografia", field_type: "long_text" as const, value: "Texto", config: {} },
          { key: "b", label: "Cor dos olhos", field_type: "short_text" as const, value: "Verde", config: {} },
        ],
      },
    ];
    const nextSchema = JSON.stringify([
      {
        name: "Lugar",
        fields: [
          { label: "Biografia", field_type: "long_text", value: "", config: {} },
          { label: "Clima", field_type: "short_text", value: "", config: {} },
        ],
      },
    ]);
    const analysis = analyzeTemplateSwitch(current, nextSchema);
    expect(analysis.keptFields).toEqual(["Biografia"]);
    expect(analysis.discardedFields).toEqual(["Cor dos olhos"]);
    expect(analysis.mergedCategories[0].fields[0].value).toBe("Texto");
  });
});
