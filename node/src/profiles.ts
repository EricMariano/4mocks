import { readFileSync } from "node:fs";
import { characters, checkKeys, choiceIndex, GenerationError, metadata, type Metadata } from "./core.js";
import { generateDocument } from "./documents.js";
import type { CnpjType } from "./rules.js";

interface Capital { uf: string; city: string; ddd: string; postal_prefix: string; ie_mask: string }
const catalog: {
  capitals: Capital[];
  first_names: { name: string; sex: string }[];
  last_names: string[];
  companies: string[];
  streets: string[];
  neighborhoods: string[];
  complements: string[];
  zodiac: string[];
  zodiac_start: number[];
  vehicles: { brand: string; model: string; fuel: string; type: string }[];
  colors: string[];
  test_cards: { number: string; brand: string }[];
  clients: { browser: string; os: string; device: string }[];
  timezones: string[];
} = JSON.parse(readFileSync(new URL("./catalog.json", import.meta.url), "utf8"));
const HEX = "0123456789abcdef";

export interface LocationOptions { uf?: string; city?: string; seed?: number }
interface Profiles {
  person: Person;
  company: Company;
  address: Address;
  vehicle: Vehicle;
  card: Card;
  utils: Utilities;
}
export type Kind = keyof Profiles;
export type GenerateProfileOptions = LocationOptions & {
  kind: Kind;
  cnpj_type?: CnpjType;
  mask?: boolean;
  date_format?: "iso" | "br";
};
export type ProfileResult<K extends Kind = Kind> = Metadata & { profile: Profiles[K] };

function normalize(value: string) {
  return value.trim().toLowerCase().normalize("NFD").replace(/\p{Mn}/gu, "");
}

function location(seed: number, uf?: string, city?: string): Capital {
  const { capitals } = catalog;
  const state = typeof uf === "string" && capitals.find((p) => p.uf === uf.trim().toUpperCase());
  if (uf !== undefined && !state) {
    throw new GenerationError("uf", "Use uma sigla de UF brasileira.", "UNSUPPORTED_UF");
  }
  if (city !== undefined) {
    const key = typeof city === "string" ? normalize(city) : "";
    const place = capitals.find((p) => normalize(p.city) === key);
    if (!place) throw new GenerationError("city", "Use uma das 27 capitais brasileiras.", "UNSUPPORTED_CITY");
    if (state && state !== place) {
      throw new GenerationError("city", "Use a capital da UF informada ou omita a cidade.", "LOCATION_MISMATCH");
    }
    return place;
  }
  return state || capitals[choiceIndex(seed, "profile.capital", capitals.length)];
}

function pick<K extends keyof typeof catalog>(seed: number, key: K): (typeof catalog)[K][number] {
  const values = catalog[key];
  return values[choiceIndex(seed, "profile." + key, values.length)];
}

function formatValue(value: string, template: string, enabled: boolean) {
  let index = 0;
  return enabled ? template.replace(/#/g, () => value[index++]) : value;
}

const pad = (n: number) => String(n).padStart(2, "0");
function profileDate(seed: number, kind: Kind, br: boolean) {
  const path = "profile." + kind;
  const year = (kind === "person" ? 1960 : 1980) + choiceIndex(seed, path + ".year", 45);
  const month = 1 + choiceIndex(seed, path + ".month", 12);
  const day = 1 + choiceIndex(seed, path + ".day", 28);
  const sign = (month - 1 + Number(day >= catalog.zodiac_start[month - 1])) % 12;
  const date = br ? [pad(day), pad(month), year].join("/") : [year, pad(month), pad(day)].join("-");
  return { date, sign: catalog.zodiac[sign] };
}

function address(seed: number, place: Capital, mask: boolean) {
  const postal = place.postal_prefix + characters(seed, "address.postal", 3);
  return {
    city: place.city, uf: place.uf, postal_code: formatValue(postal, "#####-###", mask),
    street: pick(seed, "streets"), number: String(1 + choiceIndex(seed, "address.number", 999)),
    complement: pick(seed, "complements"), neighborhood: pick(seed, "neighborhoods"),
  };
}
export type Address = ReturnType<typeof address>;

function registration(seed: number, kind: Kind, place: Capital, mask: boolean, br: boolean, cnpjType?: CnpjType) {
  const phone = place.ddd + "3" + characters(seed, "profile.phone", 7);
  const contact = {
    ...address(seed, place, mask), email: `${kind}.${seed}@example.com`,
    phone: formatValue(phone, "(##) ####-####", mask),
  };
  const { date, sign } = profileDate(seed, kind, br);
  const docFormat = mask ? "masked" : "raw";
  if (kind === "company") {
    const type = cnpjType === "alphanumeric" ? "cnpj_alphanumeric" : "cnpj_numeric";
    const ie = characters(seed, "company.ie", place.ie_mask.replace(/[^#]/g, "").length);
    return {
      ...contact, company_name: pick(seed, "companies"), cnpj: generateDocument({ type, seed })[docFormat],
      state_registration: formatValue(ie, place.ie_mask, mask),
      opening_date: date, website: `https://empresa-${seed}.example.com`,
    };
  }
  const first = pick(seed, "first_names");
  const last = pick(seed, "last_names");
  const mobile = place.ddd + "9" + characters(seed, "profile.mobile", 8);
  function parent(sex: string) {
    const names = catalog.first_names.filter((n) => n.sex === sex && n !== first);
    return names[choiceIndex(seed, "person.parent." + sex, names.length)].name + " " + last;
  }
  return {
    ...contact, name: first.name + " " + last, sex: first.sex,
    cpf: generateDocument({ type: "cpf", seed })[docFormat],
    rg: formatValue(characters(seed, "person.rg", 9), "##.###.###-#", mask),
    birth_date: date, zodiac_sign: sign, mother_name: parent("Feminino"), father_name: parent("Masculino"),
    mobile: formatValue(mobile, "(##) #####-####", mask),
  };
}
export type Person = Extract<ReturnType<typeof registration>, { cpf: string }>;
export type Company = Extract<ReturnType<typeof registration>, { cnpj: string }>;

function vehicle(seed: number, place: Capital, mask: boolean) {
  const letters = characters(seed, "vehicle.letters", 4, "ABCDEFGHIJKLMNOPQRSTUVWXYZ");
  const digits = characters(seed, "vehicle.digits", 3);
  const plate = letters.slice(0, 3) + digits[0] + letters[3] + digits.slice(1);
  const base = characters(seed, "vehicle.renavam", 10);
  const total = [...base].reverse().reduce((sum, c, i) => sum + Number(c) * (2 + i % 8), 0);
  const renavam = base + (total * 10 % 11) % 10;
  return {
    ...pick(seed, "vehicles"), city: place.city, uf: place.uf,
    plate: formatValue(plate, "###-####", mask), renavam: formatValue(renavam, "##########-#", mask),
    year: String(2020 + choiceIndex(seed, "vehicle.year", 6)), color: pick(seed, "colors"),
  };
}
export type Vehicle = ReturnType<typeof vehicle>;

function card(seed: number, mask: boolean) {
  const sample = pick(seed, "test_cards");
  const holder = pick(seed, "first_names").name + " " + pick(seed, "last_names");
  const month = 1 + choiceIndex(seed, "card.month", 12);
  return {
    number: formatValue(sample.number, "####-####-####-####", mask), brand: sample.brand, holder,
    expiration: pad(month) + "-" + (30 + choiceIndex(seed, "card.year", 6)), cvv: characters(seed, "card.cvv", 3),
  };
}
export type Card = ReturnType<typeof card>;

function sampleUuid(seed: number, version: 1 | 4) {
  const path = "utils.uuid" + version;
  const value = characters(seed, path, 32, HEX);
  const variant = characters(seed, path + ".variant", 1, "89ab");
  const timeHi = version === 1 ? "1eb" : value.slice(13, 16);
  const node = version === 1 ? "03" + value.slice(22) : value.slice(20);
  return [value.slice(0, 8), value.slice(8, 12), version + timeHi, variant + value.slice(17, 20), node].join("-");
}

function utilities(seed: number) {
  const plain = "4Mocks · teste " + seed;
  const ip = characters(seed, "utils.ipv6", 24, HEX);
  const mac = "02" + characters(seed, "utils.mac", 10, HEX);
  return {
    ...pick(seed, "clients"), timezone: pick(seed, "timezones"),
    ipv4: "192.0.2." + (1 + choiceIndex(seed, "utils.ipv4", 254)), ipv6: "2001:db8:" + ip.match(/.{4}/g)!.join(":"),
    mac: mac.match(/.{2}/g)!.join(":"), uuid_v1: sampleUuid(seed, 1), uuid_v4: sampleUuid(seed, 4),
    plain_text: plain, base64: Buffer.from(plain).toString("base64"),
  };
}
export type Utilities = ReturnType<typeof utilities>;

export function generateProfile<K extends Kind>(options: GenerateProfileOptions & { kind: K }): ProfileResult<K>;
export function generateProfile(options: GenerateProfileOptions): ProfileResult {
  checkKeys(options, ["kind", "uf", "city", "cnpj_type", "seed", "mask", "date_format"]);
  const { kind, cnpj_type, mask = false, date_format = "iso", uf, city } = options;
  if (!["person", "company", "address", "vehicle", "card", "utils"].includes(kind)) {
    throw new GenerationError("kind", "Use person, company, address, vehicle, card ou utils.");
  }
  if (cnpj_type !== undefined && (kind !== "company" || !["numeric", "alphanumeric"].includes(cnpj_type))) {
    throw new GenerationError("cnpj_type", "Use numeric ou alphanumeric apenas para empresas.");
  }
  if (typeof mask !== "boolean" || !["iso", "br"].includes(date_format)) {
    throw new GenerationError(typeof mask !== "boolean" ? "mask" : "date_format", "Use mask booleano e date_format iso ou br.");
  }
  const info = metadata(options.seed);
  const { seed } = info;
  if (kind === "card" || kind === "utils") {
    if (uf !== undefined || city !== undefined) {
      throw new GenerationError(uf !== undefined ? "uf" : "city", "Omita a localização para card e utils.");
    }
    return { ...info, profile: kind === "card" ? card(seed, mask) : utilities(seed) };
  }
  const place = location(seed, uf, city);
  if (kind === "vehicle") return { ...info, profile: vehicle(seed, place, mask) };
  if (kind === "address") return { ...info, profile: address(seed, place, mask) };
  return { ...info, profile: registration(seed, kind, place, mask, date_format === "br", cnpj_type) };
}
