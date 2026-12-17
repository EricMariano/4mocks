import { checkKeys, GenerationError, type Metadata } from "./core.js";
import { generateDocument } from "./documents.js";
import { generateProfile, type Company, type LocationOptions, type Person } from "./profiles.js";
import { mask, validateDocument, type Field, type Policy } from "./rules.js";

export interface GenerateTestCasesOptions extends LocationOptions {
  field: Field;
  policy?: Policy;
  include?: string[];
}
export type TestCase = { id: string; value: string } & ReturnType<typeof validateDocument>;
export interface Suite extends Metadata {
  field: Field;
  base_profile: Person | Company;
  policy: Policy;
  cases: TestCase[];
}

function resolvePolicy(field: Field, options: Policy = {}): Policy {
  checkKeys(options, ["required", "input_format", "cnpj_types", "reject_repeated_digits"], "policy");
  const { required = true, input_format = "raw_or_masked", reject_repeated_digits = true } = options;
  if (typeof required !== "boolean") throw new GenerationError("policy.required", "Use true ou false.");
  if (!["raw_or_masked", "raw", "masked"].includes(input_format)) {
    throw new GenerationError("policy.input_format", "Use raw_or_masked, raw ou masked.");
  }
  if (reject_repeated_digits !== true) {
    throw new GenerationError("policy.reject_repeated_digits", "A rejeição de dígitos repetidos é fixa.");
  }
  const policy: Policy = { required, input_format, reject_repeated_digits };
  if (field === "cpf" && "cnpj_types" in options) {
    throw new GenerationError("policy.cnpj_types", "Use cnpj_types apenas com cnpj.");
  }
  if (field === "cnpj") {
    const { cnpj_types: types = ["numeric", "alphanumeric"] } = options;
    if (!Array.isArray(types) || !types.length || types.some((t) => !["numeric", "alphanumeric"].includes(t))
        || new Set(types).size !== types.length) {
      throw new GenerationError("policy.cnpj_types", "Escolha numeric, alphanumeric ou ambos sem repetir.");
    }
    policy.cnpj_types = [...types];
  }
  return policy;
}

function caseValues(field: Field, raw: string, seed: number): Record<string, string> {
  const source = field === "cpf" ? raw : generateDocument({ type: "cnpj_alphanumeric", seed }).raw;
  const valid: Record<string, string> = field === "cpf" ? {
    "cpf.raw": raw, "cpf.masked": mask(field, raw),
  } : {
    "cnpj.numeric_raw": raw, "cnpj.numeric_masked": mask(field, raw),
    "cnpj.alpha_raw": source, "cnpj.alpha_masked": mask(field, source),
  };
  return {
    ...valid,
    [field + ".empty"]: "",
    [field + ".short"]: raw.slice(0, -1),
    [field + ".long"]: raw + "0",
    [field + ".bad_character"]: field === "cpf" ? raw.slice(0, 5) + "X" + raw.slice(6) : source.slice(0, -1) + "X",
    [field + ".bad_checksum"]: source.slice(0, -1) + (Number(source.at(-1)) + 1) % 10,
    [field + ".repeated"]: "0".repeat(raw.length),
  };
}

export function generateTestCases(options: GenerateTestCasesOptions): Suite {
  checkKeys(options, ["field", "uf", "city", "seed", "policy", "include"]);
  const { field, uf, city, seed, include } = options;
  if (field !== "cpf" && field !== "cnpj") throw new GenerationError("field", "Use cpf ou cnpj.");
  const policy = resolvePolicy(field, options.policy);
  const kind = field === "cpf" ? "person" : "company";
  const { profile, ...info } = generateProfile({ kind, uf, city, seed });
  const values = caseValues(field, "cpf" in profile ? profile.cpf : profile.cnpj, info.seed);
  if (include !== undefined) {
    if (!Array.isArray(include) || !include.length) {
      throw new GenerationError("include", "Informe uma lista não vazia de casos.");
    }
    if (include.some((key) => typeof key !== "string" || !Object.hasOwn(values, key))) {
      throw new GenerationError("include", "Selecione casos do campo informado.", "UNKNOWN_CASE");
    }
    if (new Set(include).size !== include.length) throw new GenerationError("include", "Não repita identificadores.");
  }
  const cases = Object.entries(values)
    .filter(([id]) => !include || include.includes(id))
    .map(([id, value]) => ({ id, value, ...validateDocument(field, value, policy) }));
  return { ...info, field, base_profile: profile, policy, cases };
}
