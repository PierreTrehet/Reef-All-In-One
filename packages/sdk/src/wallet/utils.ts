export const toSs58 = (address: string): string => {
  return address;
};

export const toEvm = (address: string): string | undefined => {
  if (!address) return undefined;
  return address.startsWith("0x") ? address : undefined;
};

export const shortenAddress = (address: string, start = 6, end = 4) => {
  if (!address) return "";
  if (address.length <= start + end) return address;
  return `${address.slice(0, start)}…${address.slice(-end)}`;
};
