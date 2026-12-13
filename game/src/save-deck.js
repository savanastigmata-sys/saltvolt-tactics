// Save deck: campaign progress in localStorage — furthest deck reached,
// decks secured, and the best (fewest) turns per deck. No account, no network.
const SAVE_KEY = 'saltvolt-save-v1';
export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (err) { /* storage unavailable: play unsaved */ }
  return { furthestDeck: 0, decksSecured: 0, bestTurns: {} };
}
export function recordDeckSecured(deckIndex, turnsUsed) {
  const save = loadSave();
  save.furthestDeck = Math.max(save.furthestDeck, deckIndex + 1);
  save.decksSecured += 1;
  const previous = save.bestTurns[deckIndex];
  if (!previous || turnsUsed < previous) save.bestTurns[deckIndex] = turnsUsed;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (err) { /* ignore */ }
  return save;
}
