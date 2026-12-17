import { createHash, randomBytes } from "node:crypto";

const VERSION = "v1";
export const DIGITS = "0123456789";

export class GenerationError extends Error {
  constructor(readonly field: string, message: string, readonly code = "INVALID_ARGUMENT") {
    super(message);
    this.name = "GenerationError";
  }

  toJSON() {
    return { code: this.code, field: this.field, message: this.message };
  }
}

export function checkKeys(options: unknown, allowed: string[], field = "arguments") {
  if (!options || typeof options !== "object" || Array.isArray(options)) {
    throw new GenerationError(field, "Forneça um objeto.");
  }
  for (const key of Object.keys(options)) {
    if (!allowed.includes(key)) throw new GenerationError(key, "Remova o argumento desconhecido.");
  }
}

export function metadata(seed: number = randomBytes(4).readUInt32BE()) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new GenerationError("seed", "Use um inteiro entre 0 e 4294967295.");
  }
  return { seed, generator_version: VERSION, synthetic: true } as const;
}

export type Metadata = ReturnType<typeof metadata>;

export function choiceIndex(seed: number, path: string, size: number, index = 0): number {
  const key = [VERSION, seed, path, index].join("|");
  return createHash("sha256").update(key, "utf8").digest().readUInt32BE() % size;
}

export function characters(seed: number, path: string, length: number, alphabet = DIGITS) {
  return Array.from({ length }, (_, i) => alphabet[choiceIndex(seed, path, alphabet.length, i)]).join("");
}
