/** Chooses the starter template that best fits a typed request. */
export function pickTemplateForPrompt(prompt = "") {
  const text = prompt.toLowerCase();
  if (text.includes("birthday")) return "tpl-golden-birthday";
  if (/\b(engagement|ring)\b/.test(text)) return "tpl-blush-engagement";
  if (/house\s?warming|griha|new home/.test(text)) return "tpl-warm-housewarming";
  return "tpl-royal-wedding";
}
