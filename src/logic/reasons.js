// Traduction des codes d'absence NBA (notPlayingReason) en français.
// Correspondance par sous-chaîne, dans l'ordre : les codes réels sont du type
// INACTIVE_INJURY, DNP_INJURY, INACTIVE_GLEAGUE_TWOWAY, DNP_COACH…

const RULES = [
  ['INJURY', 'Blessure'],
  ['ILLNESS', 'Maladie'],
  ['PERSONAL', 'Raison personnelle'],
  ['SUSPENSION', 'Suspension'],
  ['GLEAGUE', 'En G League'],
  ['COACH', "Choix de l'entraîneur"],
  ['REST', 'Repos'],
];

export function translateReason(code) {
  if (!code) return 'Absent';
  const hit = RULES.find(([key]) => code.includes(key));
  return hit ? hit[1] : 'Absent';
}
