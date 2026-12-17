import { characters, checkKeys, DIGITS, GenerationError, metadata, type Metadata } from "./core.js";
import { mask, withChecksum } from "./rules.js";

export type DocumentType = "cpf" | "cnpj_numeric" | "cnpj_alphanumeric";
export interface GenerateDocumentOptions {
  type: DocumentType;
  seed?: number;
}
export interface GeneratedDocument extends Metadata {
  type: DocumentType;
  raw: string;
  masked: string;
}

export function generateDocument(options: GenerateDocumentOptions): GeneratedDocument {
  checkKeys(options, ["type", "seed"]);
  const { type } = options;
  if (!["cpf", "cnpj_numeric", "cnpj_alphanumeric"].includes(type)) {
    throw new GenerationError("type", "Use cpf, cnpj_numeric ou cnpj_alphanumeric.");
  }
  const info = metadata(options.seed);
  const field = type === "cpf" ? "cpf" : "cnpj";
  const alpha = type === "cnpj_alphanumeric";
  const alphabet = alpha ? DIGITS + "ABCDEFGHIJKLMNOPQRSTUVWXYZ" : DIGITS;
  let base = characters(info.seed, `document.${type}.base`, field === "cpf" ? 9 : 12, alphabet);
  if (alpha && !/[A-Z]/.test(base)) {
    base = base.slice(0, -1) + "A";
  } else if (!alpha && new Set(base).size === 1) {
    base = base.slice(0, -1) + (Number(base.at(-1)) + 1) % 10;
  }
  const raw = withChecksum(field, base);
  return { ...info, type, raw, masked: mask(field, raw) };
}
