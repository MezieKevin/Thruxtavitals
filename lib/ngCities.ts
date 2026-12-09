import { NIGERIAN_STATES } from "@/lib/ngStates";

/** Major towns and cities keyed by Nigerian state / FCT. */
export const CITIES_BY_STATE: Record<(typeof NIGERIAN_STATES)[number], readonly string[]> = {
  Abia: ["Aba", "Arochukwu", "Bende", "Isuikwuato", "Ohafia", "Umuahia", "Other"],
  Adamawa: ["Ganye", "Gombi", "Hong", "Jimeta", "Mubi", "Numan", "Yola", "Other"],
  "Akwa Ibom": ["Abak", "Eket", "Ikot Abasi", "Ikot Ekpene", "Oron", "Uyo", "Other"],
  Anambra: ["Awka", "Ekwulobia", "Nnewi", "Obosi", "Ogidi", "Onitsha", "Other"],
  Bauchi: ["Azare", "Bauchi", "Jama'are", "Misau", "Ningi", "Other"],
  Bayelsa: ["Brass", "Nembe", "Ogbia", "Sagbama", "Yenagoa", "Other"],
  Benue: ["Gboko", "Katsina-Ala", "Makurdi", "Otukpo", "Vandeikya", "Other"],
  Borno: ["Bama", "Biu", "Dikwa", "Gwoza", "Maiduguri", "Monguno", "Other"],
  "Cross River": ["Calabar", "Ikom", "Obudu", "Ogoja", "Ugep", "Other"],
  Delta: ["Asaba", "Sapele", "Ughelli", "Warri", "Agbor", "Kwale", "Other"],
  Ebonyi: ["Abakaliki", "Afikpo", "Onueke", "Other"],
  Edo: ["Auchi", "Benin City", "Ekpoma", "Uromi", "Other"],
  Ekiti: ["Ado-Ekiti", "Ikere-Ekiti", "Ijero", "Omuo", "Other"],
  Enugu: ["Enugu", "Nsukka", "Agbani", "Awgu", "Oji River", "Other"],
  FCT: ["Abuja", "Gwagwalada", "Kuje", "Bwari", "Kwali", "Abaji", "Other"],
  Gombe: ["Bajoga", "Billiri", "Gombe", "Kaltungo", "Other"],
  Imo: ["Okigwe", "Orlu", "Owerri", "Mbaise", "Other"],
  Jigawa: ["Birnin Kudu", "Dutse", "Hadejia", "Kazaure", "Other"],
  Kaduna: ["Kaduna", "Zaria", "Kafanchan", "Kagoro", "Other"],
  Kano: ["Kano", "Wudil", "Rano", "Gwarzo", "Bichi", "Other"],
  Katsina: ["Daura", "Funtua", "Katsina", "Malumfashi", "Other"],
  Kebbi: ["Argungu", "Birnin Kebbi", "Jega", "Yauri", "Zuru", "Other"],
  Kogi: ["Ankpa", "Idah", "Kabba", "Lokoja", "Okene", "Other"],
  Kwara: ["Ilorin", "Jebba", "Offa", "Omu-Aran", "Other"],
  Lagos: [
    "Agege",
    "Ajah",
    "Alimosho",
    "Apapa",
    "Badagry",
    "Epe",
    "Festac",
    "Ibeju-Lekki",
    "Ikeja",
    "Ikorodu",
    "Ikoyi",
    "Lagos Island",
    "Lekki",
    "Mushin",
    "Ojo",
    "Surulere",
    "Victoria Island",
    "Yaba",
    "Other",
  ],
  Nasarawa: ["Akwanga", "Keffi", "Lafia", "Nasarawa", "Other"],
  Niger: ["Bida", "Kontagora", "Minna", "Suleja", "Other"],
  Ogun: ["Abeokuta", "Ijebu Ode", "Ilaro", "Sagamu", "Sango Ota", "Other"],
  Ondo: ["Akure", "Ondo", "Owo", "Okitipupa", "Ikare", "Other"],
  Osun: ["Ede", "Ife", "Ilesa", "Iwo", "Osogbo", "Other"],
  Oyo: ["Ibadan", "Ogbomoso", "Oyo", "Iseyin", "Saki", "Other"],
  Plateau: ["Bukuru", "Jos", "Pankshin", "Shendam", "Other"],
  Rivers: ["Port Harcourt", "Bonny", "Eleme", "Okrika", "Omoku", "Other"],
  Sokoto: ["Sokoto", "Tambuwal", "Wurno", "Other"],
  Taraba: ["Jalingo", "Wukari", "Bali", "Takum", "Other"],
  Yobe: ["Damaturu", "Potiskum", "Gashua", "Nguru", "Other"],
  Zamfara: ["Gusau", "Kaura Namoda", "Talata Mafara", "Other"],
};

export function citiesForState(state: string): readonly string[] {
  if (state in CITIES_BY_STATE) {
    return CITIES_BY_STATE[state as keyof typeof CITIES_BY_STATE];
  }
  return [];
}
