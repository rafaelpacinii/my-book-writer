import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useProfile } from "@/hooks/useProfile";
import { useCodex, useCodexContexts, useCodexTemplates } from "@/hooks/useCodex";
import { useCodexEntityTypes } from "@/hooks/useCodexEntityTypes";
import { useResource } from "@/hooks/useResource";
import { codexScopeResource, emptyCodexScope } from "@/lib/data/codexResources";
import {
  completeCodexDraft,
  discardCodexDraft,
  getCodexDraft,
  listCodexDrafts,
  saveCodexDraft,
} from "@/lib/api/codexDrafts";
import {
  analyzeTemplateSwitch,
  CODEX_DRAFT_STEPS,
  draftCategoriesFromSchema,
  emptyDraftPayload,
  validateCodexDraft,
} from "@/utils/codexDraftValidation";
import { codexHref, codexSheetHref, contextScope } from "@/utils/codexHub";
import type { CodexKind, CodexScopeInput } from "@/types/codex";
import type {
  CodexDraftCategory,
  CodexDraftField,
  CodexDraftFieldError,
  CodexDraftPayload,
  CodexDraftStepKey,
} from "@/types/codexDraft";

export interface PendingTemplateSwitch {
  templateId: string;
  templateName: string;
  keptFields: string[];
  discardedFields: string[];
  mergedCategories: CodexDraftCategory[];
  schemaJson: string;
}

export function useCodexDraftFlow() {
  const go = useNavigate();
  const [params] = useSearchParams();
  const profile = useProfile();
  const profileId = profile.profile?.id ?? "";
  const bookId = params.get("bookId");
  const seriesId = params.get("seriesId");
  const universeId = params.get("universeId");
  const initialKindParam = params.get("kind") ?? "";
  const initialTemplateParam = params.get("templateId") ?? "";
  const initialDraftId = params.get("draftId") ?? "";

  const requested: CodexScopeInput | null = useMemo(() => {
    if (!profileId) return null;
    if (seriesId) return { profile_id: profileId, series_id: seriesId };
    if (bookId) return { profile_id: profileId, book_id: bookId };
    if (universeId) return { profile_id: profileId, universe_id: universeId };
    return null;
  }, [profileId, bookId, seriesId, universeId]);

  const resolved = useResource(requested ? codexScopeResource(requested) : emptyCodexScope);
  const contexts = useCodexContexts(profileId || undefined);
  const typesState = useCodexEntityTypes(profileId || undefined);
  const target = (requested ? resolved.data : null) ?? requested;
  const context = useMemo(() => {
    if (!target) return undefined;
    const k = target.universe_id ? "universe" : target.series_id ? "series" : "book";
    const id = target.universe_id ?? target.series_id ?? target.book_id;
    return contexts.contexts.find((c) => c.kind === k && c.id === id);
  }, [contexts.contexts, target]);

  const scope: CodexScopeInput | null = requested ?? (context && profileId ? contextScope(profileId, context) : null);
  const catalog = useCodex(scope);

  const [draftId, setDraftId] = useState<string>(initialDraftId);
  const [typeId, setTypeId] = useState<string>("");
  const [templateId, setTemplateId] = useState<string>(initialTemplateParam);
  const [snapshotJson, setSnapshotJson] = useState<string>("[]");
  const [payload, setPayload] = useState<CodexDraftPayload>(() => emptyDraftPayload());
  const [step, setStep] = useState<CodexDraftStepKey>("template");
  const [errors, setErrors] = useState<CodexDraftFieldError[]>([]);
  const [statusMsg, setStatusMsg] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [loadedKey, setLoadedKey] = useState<string>("");
  const [discardOpen, setDiscardOpen] = useState(false);
  const [pendingSwitch, setPendingSwitch] = useState<PendingTemplateSwitch | null>(null);
  const [focusFieldKey, setFocusFieldKey] = useState<string | null>(null);
  const submitLock = useRef(false);

  const selectedType = typesState.types.find((t) => t.id === typeId)
    ?? typesState.types.find((t) => t.slug === initialKindParam || t.id === initialKindParam)
    ?? typesState.types[0];
  const family: CodexKind = selectedType?.family
    ?? (initialKindParam === "location" || initialKindParam === "lore" ? initialKindParam : "character");
  const models = useCodexTemplates(profileId || undefined, family);
  const activeTemplate = models.templates.find((t) => t.id === templateId)
    ?? (selectedType?.default_template_id ? models.templates.find((t) => t.id === selectedType.default_template_id) : undefined)
    ?? models.templates.find((t) => t.preset_key)
    ?? models.templates[0];

  // Carrega rascunho existente (por draftId ou último pendente no escopo)
  useEffect(() => {
    if (!scope || !context || loadedKey === `${context.id}:${initialDraftId}`) return;
    let active = true;
    const key = `${context.id}:${initialDraftId}`;
    const load = async () => {
      try {
        const draft = initialDraftId
          ? await getCodexDraft(scope, initialDraftId)
          : (await listCodexDrafts(scope))[0] ?? null;
        if (!active) return;
        if (draft) {
          setDraftId(draft.id);
          if (draft.entity_type_id) setTypeId(draft.entity_type_id);
          if (draft.template_id) setTemplateId(draft.template_id);
          setSnapshotJson(draft.template_snapshot_json || "[]");
          setPayload(JSON.parse(draft.payload_json) as CodexDraftPayload);
          setStep(draft.step_key || "template");
          setStatusMsg("Rascunho retomado.");
        }
      } catch {
        /* ignore load error on fresh creation */
      } finally {
        if (active) setLoadedKey(key);
      }
    };
    void load();
    return () => { active = false; };
  }, [scope, context, initialDraftId, loadedKey]);

  // Inicializa categorias a partir do modelo quando vazio
  useEffect(() => {
    if (!loadedKey || payload.categories.length > 0 || !activeTemplate) return;
    setTemplateId(activeTemplate.id);
    setSnapshotJson(activeTemplate.schema_json);
    setPayload((prev) => prev.categories.length > 0 ? prev : {
      ...prev,
      categories: draftCategoriesFromSchema(activeTemplate.schema_json),
    });
  }, [loadedKey, activeTemplate, payload.categories.length]);

  const applyTemplateImmediate = useCallback((nextId: string, schemaJson: string, categories: CodexDraftCategory[]) => {
    setTemplateId(nextId);
    setSnapshotJson(schemaJson);
    setPayload((prev) => ({ ...prev, categories }));
    setPendingSwitch(null);
    setStatusMsg("Modelo atualizado.");
  }, []);

  const chooseTemplate = useCallback((nextId: string) => {
    const next = models.templates.find((t) => t.id === nextId);
    if (!next || next.id === templateId) return;
    const analysis = analyzeTemplateSwitch(payload.categories, next.schema_json);
    if (analysis.discardedFields.length > 0) {
      setPendingSwitch({
        templateId: next.id,
        templateName: next.name,
        keptFields: analysis.keptFields,
        discardedFields: analysis.discardedFields,
        mergedCategories: analysis.mergedCategories,
        schemaJson: next.schema_json,
      });
    } else {
      applyTemplateImmediate(next.id, next.schema_json, analysis.mergedCategories);
    }
  }, [models.templates, templateId, payload.categories, applyTemplateImmediate]);

  const chooseType = useCallback((nextTypeId: string) => {
    setTypeId(nextTypeId);
    const nextType = typesState.types.find((t) => t.id === nextTypeId);
    if (nextType && nextType.family !== family) {
      setTemplateId("");
      setPayload((prev) => ({ ...prev, categories: [] }));
    }
  }, [typesState.types, family]);

  const updateField = useCallback((categoryKey: string, fieldKey: string, patch: Partial<CodexDraftField>) => {
    setPayload((prev) => ({
      ...prev,
      categories: prev.categories.map((cat) => cat.key !== categoryKey ? cat : {
        ...cat,
        fields: cat.fields.map((f) => f.key !== fieldKey ? f : { ...f, ...patch }),
      }),
    }));
    setErrors((prev) => prev.filter((e) => e.field_key !== fieldKey));
  }, []);

  const persistDraft = useCallback(async (stepOverride?: CodexDraftStepKey, overridePayload?: CodexDraftPayload) => {
    if (!scope || context?.is_archived) return null;
    setSavingDraft(true);
    setErrorMsg(null);
    try {
      const saved = await saveCodexDraft({
        id: draftId || null,
        scope,
        kind: family,
        entity_type_id: selectedType?.id ?? null,
        template_id: activeTemplate?.id ?? null,
        template_snapshot_json: snapshotJson || activeTemplate?.schema_json || "[]",
        payload_json: JSON.stringify(overridePayload ?? payload),
        step_key: stepOverride ?? step,
      });
      setDraftId(saved.id);
      setStatusMsg("Rascunho salvo localmente.");
      return saved;
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Não foi possível salvar o rascunho.");
      return null;
    } finally {
      setSavingDraft(false);
    }
  }, [scope, context, draftId, family, selectedType, activeTemplate, snapshotJson, payload, step]);

  const jumpToError = useCallback((err: CodexDraftFieldError) => {
    setStep(err.step_key);
    setFocusFieldKey(err.field_key);
  }, []);

  const complete = useCallback(async () => {
    if (!scope || submitLock.current || context?.is_archived) return;
    const localErrors = validateCodexDraft(payload);
    if (localErrors.length > 0) {
      setErrors(localErrors);
      jumpToError(localErrors[0]);
      setErrorMsg("Preencha os campos obrigatórios destacados antes de concluir.");
      return;
    }
    submitLock.current = true;
    setBusy(true);
    setErrorMsg(null);
    try {
      const saved = await persistDraft("review");
      if (!saved) return;
      const result = await completeCodexDraft(scope, saved.id);
      if (!result.sheet || result.errors.length > 0) {
        setErrors(result.errors);
        if (result.errors[0]) jumpToError(result.errors[0]);
        setErrorMsg("Revise os campos pendentes antes de concluir a ficha.");
        return;
      }
      void go(codexSheetHref(scope, result.sheet.entity.id, result.sheet.entity.kind));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Não foi possível concluir a ficha. Seu rascunho foi preservado.");
    } finally {
      submitLock.current = false;
      setBusy(false);
    }
  }, [scope, context, payload, persistDraft, jumpToError, go]);

  const confirmDiscard = useCallback(async () => {
    setDiscardOpen(false);
    if (scope && draftId) await discardCodexDraft(scope, draftId);
    if (context) void go(codexHref(context, "all", "overview"));
    else void go("/library");
  }, [scope, draftId, context, go]);

  const stepIndex = CODEX_DRAFT_STEPS.findIndex((s) => s.key === step);
  const backHref = context ? codexHref(context, "all", "overview") : "/library";
  const pendingErrors = useMemo(() => validateCodexDraft(payload), [payload]);

  return {
    profileId, scope, context, catalog, types: typesState.types, models,
    selectedType, family, activeTemplate, draftId, payload, setPayload,
    step, setStep, stepIndex, errors, pendingErrors, statusMsg, setStatusMsg,
    errorMsg, setErrorMsg, busy, savingDraft, discardOpen, setDiscardOpen,
    pendingSwitch, setPendingSwitch, applyTemplateImmediate, chooseTemplate, chooseType,
    updateField, persistDraft, complete, confirmDiscard, backHref,
    focusFieldKey, clearFocusFieldKey: () => setFocusFieldKey(null),
    goBackStep: () => { if (stepIndex > 0) setStep(CODEX_DRAFT_STEPS[stepIndex - 1].key); },
    goNextStep: () => { if (stepIndex < CODEX_DRAFT_STEPS.length - 1) setStep(CODEX_DRAFT_STEPS[stepIndex + 1].key); },
    archived: Boolean(context?.is_archived),
    isLoading: profile.isLoading || contexts.isLoading || typesState.isLoading || Boolean(requested && resolved.isLoading),
  };
}

export type CodexDraftFlow = ReturnType<typeof useCodexDraftFlow>;
