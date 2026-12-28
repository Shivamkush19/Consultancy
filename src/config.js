// ============================================================
//  SITE CONFIG — naam, area, delivery sab yahin se badlega.
//  Atul: naam pakka ho to sirf BRAND.name badalna hai.
// ============================================================

export const BRAND = {
  name: 'Kisan Store', // TODO: final naam Atul pakka karega
  tagline: 'बीज, खाद, दवाई — फटाफट खेत तक',
};

// Order WhatsApp par is number par jayega (WhatsApp Business)
export const WHATSAPP_NUMBER = '919758864035';
// Call ke liye number
export const CALL_NUMBER = '8630883629';

// Delivery area lock: sirf in PIN code / gaon mein order khulega.
// Baaki sab ko "Coming Soon" dikhega.
// TODO: Atul area ki list dega, yahan bharni hai.
export const SERVICE_PINCODES = ['283142']; // Kathfori (placeholder)
export const SERVICE_VILLAGES = ['kathfori', 'कठफोरी']; // placeholder

export const MIN_ORDER = 299; // TODO: Atul pakka karega
export const FREE_DELIVERY_ABOVE = 1499; // Atul 28 Dec 2026: ₹1499 se upar free delivery
export const DELIVERY_FEE = 49; // TODO: Atul pakka karega — isse kam order par delivery charge
export const DELIVERY_NOTE = 'सुबह 11 बजे तक ऑर्डर, शाम तक डिलीवरी'; // TODO: Atul pakka karega
