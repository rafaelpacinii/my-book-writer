import type { CodexEntity, CodexEntityType, CodexKind } from "@/types/codex";
import type { CodexStore } from "@/lib/codex/storage";
import { uuidV7 } from "@/utils/uuidV7";

export interface SystemTypeDefinition {
  slug: string;
  name: string;
  plural_name: string;
  family: CodexKind;
  icon: string;
  can_be_pov: boolean;
  can_be_location: boolean;
}

export const SYSTEM_CODEX_TYPES: readonly SystemTypeDefinition[] = [
  { slug: "character", name: "Personagem", plural_name: "Personagens", family: "character", icon: "user-round", can_be_pov: true, can_be_location: false },
  { slug: "location", name: "Lugar", plural_name: "Lugares", family: "location", icon: "map-pin", can_be_pov: false, can_be_location: true },
  { slug: "organization", name: "Organização", plural_name: "Organizações", family: "lore", icon: "building-2", can_be_pov: false, can_be_location: false },
  { slug: "species", name: "Povo ou espécie", plural_name: "Povos e espécies", family: "lore", icon: "users", can_be_pov: false, can_be_location: false },
  { slug: "culture", name: "Cultura", plural_name: "Culturas", family: "lore", icon: "landmark", can_be_pov: false, can_be_location: false },
  { slug: "religion", name: "Religião", plural_name: "Religiões", family: "lore", icon: "flame", can_be_pov: false, can_be_location: false },
  { slug: "language", name: "Idioma", plural_name: "Idiomas", family: "lore", icon: "languages", can_be_pov: false, can_be_location: false },
  { slug: "object", name: "Objeto", plural_name: "Objetos", family: "lore", icon: "gem", can_be_pov: false, can_be_location: false },
  { slug: "magic_system", name: "Sistema de magia", plural_name: "Sistemas de magia", family: "lore", icon: "wand-sparkles", can_be_pov: false, can_be_location: false },
  { slug: "technology", name: "Tecnologia", plural_name: "Tecnologias", family: "lore", icon: "cpu", can_be_pov: false, can_be_location: false },
  { slug: "lore", name: "Conceito", plural_name: "Conceitos", family: "lore", icon: "sparkles", can_be_pov: false, can_be_location: false },
];

export function ensureSystemEntityTypes(store: CodexStore, profileId: string) {
  const list = store.entityTypes ?? (store.entityTypes = []);
  const now = new Date().toISOString();
  SYSTEM_CODEX_TYPES.forEach((spec, index) => {
    const exists = list.some((item) => item.profile_id === profileId && item.slug === spec.slug && !item.deleted_at);
    if (exists) return;
    list.push({
      id: uuidV7(),
      profile_id: profileId,
      slug: spec.slug,
      name: spec.name,
      plural_name: spec.plural_name,
      family: spec.family,
      icon: spec.icon,
      can_be_pov: spec.can_be_pov,
      can_be_location: spec.can_be_location,
      default_template_id: null,
      is_system: true,
      position: index,
      created_at: now,
      updated_at: now,
      deleted_at: null,
    });
  });
}

export function resolveEntityType(
  entity: Pick<CodexEntity, "kind" | "entity_type_id">,
  types: CodexEntityType[],
): CodexEntityType | undefined {
  if (entity.entity_type_id) {
    const byId = types.find((item) => item.id === entity.entity_type_id && !item.deleted_at);
    if (byId) return byId;
  }
  return types.find((item) => item.slug === entity.kind && !item.deleted_at);
}

export function makeTypeSlug(name: string): string {
  const normalized = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const slug = normalized.replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  return slug || `custom_${uuidV7().slice(-8)}`;
}
