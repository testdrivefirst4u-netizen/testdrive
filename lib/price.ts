// Vehicle prices (priceMin / priceMax / exShowroomPrice) are stored in RUPEES.
export function formatPrice(rupees: number | null | undefined): string {
  if (!rupees || rupees <= 0) return "";
  if (rupees >= 1e7) return `₹${(rupees / 1e7).toFixed(2)} Crore`;
  if (rupees >= 1e5) return `₹${(rupees / 1e5).toFixed(2)} Lakh`;
  return `₹${Math.round(rupees).toLocaleString("en-IN")}`;
}

/** Short form for tight spaces: ₹5.81 L / ₹1.20 Cr */
export function formatPriceShort(rupees: number | null | undefined): string {
  if (!rupees || rupees <= 0) return "";
  if (rupees >= 1e7) return `₹${(rupees / 1e7).toFixed(2)} Cr`;
  if (rupees >= 1e5) return `₹${(rupees / 1e5).toFixed(2)} L`;
  return `₹${Math.round(rupees).toLocaleString("en-IN")}`;
}
