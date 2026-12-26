const URL_PATTERN = /(https?:\/\/[^\s)>"']+)/gi;

/**
 * Formats raw offer text safely as plain text with explicit [URL Non-Aktif] markers.
 * Never outputs clickable anchor tags or triggers navigation.
 */
export function formatSafeRawText(rawText) {
  if (!rawText) return "";
  return rawText.replace(URL_PATTERN, "$1 [URL Non-Aktif]");
}
