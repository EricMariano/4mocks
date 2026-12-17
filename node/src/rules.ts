export type Field = "cpf" | "cnpj";
export type CnpjType = "numeric" | "alphanumeric";
export interface Policy {
  required?: boolean;
  input_format?: "raw_or_masked" | "raw" | "masked";
  cnpj_types?: CnpjType[];
  reject_repeated_digits?: true;
}

export function withChecksum(field: Field, base: string): string {
  for (let step = 0; step < 2; step++) {
    let total = 0;
    for (let i = 0; i < base.length; i++) {
      const weight = 2 + (field === "cpf" ? i : i % 8);
      total += (base.charCodeAt(base.length - 1 - i) - 48) * weight;
    }
    const remainder = total % 11;
    base += remainder < 2 ? 0 : 11 - remainder;
  }
  return base;
}

export function mask(field: Field, raw: string): string {
  if (field === "cpf") {
    return `${raw.slice(0, 3)}.${raw.slice(3, 6)}.${raw.slice(6, 9)}-${raw.slice(9)}`;
  }
  return `${raw.slice(0, 2)}.${raw.slice(2, 5)}.${raw.slice(5, 8)}/${raw.slice(8, 12)}-${raw.slice(12)}`;
}

function reasonFor(field: Field, value: string, policy: Policy) {
  if (value === "") return policy.required === false ? "optional_empty" : "required";
  const raw = value.replace(/[./-]/g, "");
  const pattern = field === "cpf" ? /^[0-9]*$/ : /^[A-Z0-9]{0,12}[0-9]*$/;
  if (!pattern.test(raw)) return "invalid_character";
  if (raw.length !== (field === "cpf" ? 11 : 14)) return "wrong_length";
  const masked = value !== raw;
  if (masked && value !== mask(field, raw)) return "malformed_mask";
  if (new Set(raw).size === 1) return "repeated_digits";
  if (raw !== withChecksum(field, raw.slice(0, -2))) return "invalid_checksum";
  if (field === "cnpj" && policy.cnpj_types) {
    const variant = /[A-Z]/.test(raw) ? "alphanumeric" : "numeric";
    if (!policy.cnpj_types.includes(variant)) return "type_not_allowed";
  }
  const format = policy.input_format ?? "raw_or_masked";
  if (format !== "raw_or_masked" && format !== (masked ? "masked" : "raw")) return "format_not_allowed";
  return "valid";
}

export function validateDocument(field: Field, value: string, policy: Policy = {}) {
  const reason = reasonFor(field, value, policy);
  const expected = reason === "valid" || reason === "optional_empty" ? "accept" : "reject";
  return { expected, reason } as const;
}
