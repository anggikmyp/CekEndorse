import "server-only";

export interface RedactionSummary {
  emailsRedacted: number;
  phonesRedacted: number;
  contactsRedacted: number;
}

export interface RedactionResult {
  redactedText: string;
  summary: RedactionSummary;
}

const EMAIL_PATTERN =
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;

// Matches Indonesian mobile & landline formats:
// 0812-3456-7890, +62 812 3456 7890, 628123456789, (021) 555-1234, 0812.3456.7890
const INDONESIAN_PHONE_PATTERN =
  /(?<!\w)(?:(?:\+62|62|0)[\s.-]?8[1-9](?:[\s.-]?\d){6,12}|(?:\+62|62|\(0\d{2,3}\)|0\d{2,3})[\s.-]?\d{3,4}[\s.-]?\d{3,5})\b/g;

// Matches personal contact names explicitly labeled after PIC / Contact Person / Hubungi / CP
// Preserves brand names and URLs so risk detection can still inspect suspicious links.
const LABELED_CONTACT_NAME_PATTERN =
  /(\b(?:PIC|Contact\s*Person|CP|Hubungi|Narahubung|Nama\s*PIC)\s*[:\-]\s*)(?!(?:https?:\/\/|www\.|\[REDACTED_))([A-Z][a-zA-Z'.]+(?:\s+[A-Z][a-zA-Z'.]+){0,2})/gi;

/**
 * Redacts personal contact details (emails, Indonesian phone numbers, and
 * explicitly labeled PIC contact names) before untrusted offer or brand text
 * is sent to an external AI provider (FR-15, FR-22, Architecture Section 9).
 *
 * URLs are intentionally preserved as plain text so Phase B4 risk rules can
 * inspect suspicious domains without ever fetching or opening URLs.
 */
export function redactOfferTextForAi(rawText: string): RedactionResult {
  let emailsRedacted = 0;
  let phonesRedacted = 0;
  let contactsRedacted = 0;

  let text = rawText.replace(EMAIL_PATTERN, () => {
    emailsRedacted += 1;
    return "[REDACTED_EMAIL]";
  });

  text = text.replace(INDONESIAN_PHONE_PATTERN, () => {
    phonesRedacted += 1;
    return "[REDACTED_PHONE]";
  });

  text = text.replace(
    LABELED_CONTACT_NAME_PATTERN,
    (_match, prefix: string) => {
      contactsRedacted += 1;
      return `${prefix}[REDACTED_CONTACT]`;
    },
  );

  return {
    redactedText: text,
    summary: {
      emailsRedacted,
      phonesRedacted,
      contactsRedacted,
    },
  };
}
