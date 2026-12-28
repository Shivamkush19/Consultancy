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

// Delivery area lock (Atul ne 28 Dec 2026 ko map par confirm kiya):
// Karhal centre se 5 km circle. Dukaan (Kathfori) is area se bahar hai —
// startup dukaan se alag Karhal side se shuru hoga.
export const SERVICE_CENTRE = { lat: 27.0033264, lng: 78.9404642, name: 'Karhal' };
export const SERVICE_RADIUS_KM = 5;
// Circle ke andar ke PIN code / gaon (map data se; Atul list badha sakta hai)
export const SERVICE_PINCODES = ['205264']; // Karhal
export const SERVICE_VILLAGES = ['karhal', 'करहल', 'ahladpura', 'saifai', 'सैफई'];

export const MIN_ORDER = 299; // TODO: Atul pakka karega
export const FREE_DELIVERY_ABOVE = 1499; // Atul 28 Dec 2026: ₹1499 se upar free delivery
export const DELIVERY_FEE = 49; // TODO: Atul pakka karega — isse kam order par delivery charge
export const DELIVERY_NOTE = 'सुबह 11 बजे तक ऑर्डर, शाम तक डिलीवरी'; // TODO: Atul pakka karega
