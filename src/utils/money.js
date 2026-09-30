export const currency = "ARS";
export const formatMoney = (cents = 0, curr = currency) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: curr,
    maximumFractionDigits: 2,
  }).format(cents / 100);
export const parseMoney = (value) =>
  Math.round((Number(String(value).replace(",", ".")) || 0) * 100);
export const id = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now()}-${Math.random().toString(36).slice(2)}`;
export const monthLabel = (date) =>
  new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric" }).format(
    date,
  );
