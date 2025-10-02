export type ClassPrimitive = string | number | bigint;
export type ClassDictionary = {
  [id: string]: boolean | undefined | null;
};
export type ClassValue = ClassPrimitive | false | null | undefined | ClassDictionary | ClassValue[];

const toVal = (mix: ClassValue): string => {
  if (typeof mix === "string") {
    return mix;
  }
  if (typeof mix === "number" || typeof mix === "bigint") {
    return String(mix);
  }
  if (Array.isArray(mix)) {
    return mix.map(toVal).filter(Boolean).join(" ");
  }
  if (mix && typeof mix === "object") {
    return Object.keys(mix)
      .filter((key) => (mix as ClassDictionary)[key])
      .join(" ");
  }
  return "";
};

export const cn = (...inputs: ClassValue[]): string => inputs.map(toVal).filter(Boolean).join(" ");
