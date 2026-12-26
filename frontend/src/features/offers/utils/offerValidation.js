import { OFFER_RAW_TEXT_MAX_LENGTH } from "../constants/offerPlatforms";

export function formatCharCount(count) {
  return new Intl.NumberFormat("id-ID").format(count);
}

export function validateOfferIntake({ rawText, sourcePlatform }) {
  const errors = {};
  const trimmed = (rawText ?? "").trim();

  if (!trimmed) {
    errors.rawText = "Teks tawaran tidak boleh kosong. Tempel pesan tawaran terlebih dahulu.";
  } else if (trimmed.length > OFFER_RAW_TEXT_MAX_LENGTH) {
    const excess = trimmed.length - OFFER_RAW_TEXT_MAX_LENGTH;
    errors.rawText = `Teks melebihi batas maksimal 4.000 karakter. Ringkas minimal ${formatCharCount(
      excess,
    )} karakter agar dapat disimpan.`;
  }

  if (sourcePlatform && sourcePlatform.trim().length > 64) {
    errors.sourcePlatform = "Platform asal maksimal 64 karakter.";
  }

  return errors;
}
