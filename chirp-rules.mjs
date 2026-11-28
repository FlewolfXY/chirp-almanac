export const CHIRP_CHAPTER_BIAS = .60;
export const CHIRP_LETTER_CHANCE = .20;
export const CHIRP_LETTER_COUNT = 12;
export const CHIRP_PHOTO_CHANCE = .09;
export const CHIRP_PHOTO_COUNT = 6;

const chapters = [
  ['spring', '春日花信'],
  ['summer', '盛夏汽水'],
  ['autumn', '秋日栗香'],
  ['winter', '冬日炉边'],
  ['festival', '节日灯会'],
  ['dream', '枕边奇梦'],
];
const ranks = [
  'N','N','N','N','N','N','R','R','R','R','SR','SR','SR','SSR','SSR','SECRET',
];
export const CHIRP_CHAPTERS = chapters.map(([key, name], i) => ({
  id: i + 1,
  key,
  name,
  ids: ranks.map((_, j) => 'chirp-' + String(i * ranks.length + j + 1).padStart(2, '0')),
}));
const chart = new Map();
for (const chapter of CHIRP_CHAPTERS) {
  chapter.ids.forEach((id, i) => chart.set(id, { chapter, rank:ranks[i] }));
}
export const chapterOf = id => chart.get(id)?.chapter ?? null;
export const chirpRank = id => chart.get(id)?.rank ?? null;
