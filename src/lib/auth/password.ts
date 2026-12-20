/**
 * A friendly password strength meter: it never blocks a sign-up, it only says how easy the
 * password is to guess. The server's own minimum length still applies.
 */
export type Strength = 0 | 1 | 2 | 3 | 4;

const COMMON = new Set([
  "123456",
  "1234567",
  "12345678",
  "123456789",
  "1234567890",
  "password",
  "password1",
  "qwerty",
  "qwerty123",
  "111111",
  "000000",
  "abc123",
  "iloveyou",
  "admin",
  "welcome",
  "letmein",
  "monkey",
  "dragon",
  "football",
  "baseball",
  "sunshine",
  "princess",
  "123123",
  "654321",
  "112233",
  "cravio",
  "cravio123",
  "aaaaaa",
  "asdfgh",
  "zxcvbn",
]);

/** 0 (very easy to guess) to 4 (strong). */
export function passwordStrength(pw: string, email = ""): Strength {
  if (!pw) return 0;
  const lower = pw.toLowerCase();
  if (COMMON.has(lower)) return 0;
  const local = email.split("@")[0]?.toLowerCase() ?? "";
  if (local.length >= 3 && lower.includes(local)) return 0;
  if (/^(.)\1+$/.test(pw)) return 0;
  // Runs like 123456 or abcdef.
  const seq = "0123456789abcdefghijklmnopqrstuvwxyz";
  if (pw.length >= 4 && (seq.includes(lower) || seq.split("").reverse().join("").includes(lower)))
    return 0;

  let classes = 0;
  if (/[a-z\u0590-\u05ff\u0600-\u06ff\u0400-\u04ff]/.test(pw)) classes++;
  if (/[A-Z]/.test(pw)) classes++;
  if (/\d/.test(pw)) classes++;
  if (/[^\p{L}\p{N}]/u.test(pw)) classes++;
  const unique = new Set(pw).size;

  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (classes >= 2) score++;
  if (classes >= 3 && pw.length >= 10) score++;
  if (unique < 5) score = Math.min(score, 1);
  if (pw.length < 8) score = Math.min(score, 1);
  return Math.max(0, Math.min(4, score)) as Strength;
}

/** Easy enough to guess that the person is warned (and may still go ahead). */
export const isGuessable = (s: Strength) => s <= 1;
