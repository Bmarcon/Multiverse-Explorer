// Where each painted house keeps its windows, and which of its chimneys draw. Measured off the pictures, from the foot of the building.
type At = readonly [x: number, y: number];
export interface House { win: readonly At[]; smoke?: At }
const h = (win: At[], smoke?: At): House => ({ win, smoke });
export const HOUSES: Record<string, House> = {
  bd_frost_0: h([[-64, -62], [62, -62]], [70, -226]), bd_frost_1: h([[-64, -62], [62, -62]], [69, -226]), bd_frost_2: h([[-52, -58], [68, -106]], [30, -222]),
  bd_ash_0: h([[72, -58]]), bd_ash_1: h([[-61, -62], [60, -62]], [70, -226]), bd_ash_2: h([[-36, -112], [42, -100]], [46, -206]),
  bd_verdant_0: h([[-52, -74], [66, -74]], [54, -222]), bd_verdant_1: h([[-64, -66], [64, -66]], [70, -228]), bd_verdant_2: h([[-64, -58], [66, -58]], [46, -216]),
  bd_fungal_0: h([[-56, -72], [22, -118]], [75, -232]), bd_fungal_1: h([[-70, -62], [84, -56]], [64, -222]), bd_fungal_2: h([[-36, -44], [34, -44]]),
  bd_glass_0: h([]), bd_glass_1: h([[-58, -64], [62, -64]], [68, -218]), bd_glass_2: h([[-60, -60], [60, -58]], [67, -216]),
  bd_drowned_0: h([[-62, -124], [62, -124]], [69, -234]), bd_drowned_1: h([[-62, -62], [60, -62]], [76, -168]), bd_drowned_2: h([[-57, -62], [66, -62]], [41, -212]),
  bd_meadow_0: h([[-62, -62], [62, -62]], [69, -228]), bd_meadow_1: h([[-84, -60], [82, -60]]), bd_meadow_2: h([[-64, -64], [60, -64]], [70, -226]),
  bd_crystal_0: h([[-62, -72], [68, -72]]), bd_crystal_1: h([[-50, -44], [46, -46]]), bd_crystal_2: h([[-66, -44], [70, -44]]),
  bd_city_0: h([[-62, -74], [62, -74]], [64, -234]), bd_city_1: h([[-52, -50], [62, -50]]), bd_city_2: h([[68, -58], [0, -142]], [-60, -206]),
  bd_neon_0: h([[-30, -58], [68, -62]], [82, -218]), bd_neon_1: h([[-56, -42], [68, -106]], [-64, -226]), bd_neon_2: h([[0, -46], [-64, -44]]),
  bd_reef_0: h([[-64, -78], [68, -78]], [77, -210]), bd_reef_1: h([[-44, -72], [56, -72]]), bd_reef_2: h([[-32, -98], [31, -98]]),
  bd_autumn_0: h([[-21, -76], [18, -76]]), bd_autumn_1: h([[-64, -64], [60, -64]], [70, -228]), bd_autumn_2: h([[-58, -70], [64, -70]]),
  bd_sky_0: h([[-76, -64], [70, -62]]), bd_sky_1: h([[-40, -70], [40, -70]]), bd_sky_2: h([[-52, -62], [52, -62]]),
  bd_bloom_0: h([[-60, -58], [64, -58]], [14, -222]), bd_bloom_1: h([[-66, -70], [68, -72]], [42, -228]), bd_bloom_2: h([[-44, -44], [42, -44]]),
  bd_bone_0: h([[-42, -128], [44, -126]], [36, -222]), bd_bone_1: h([[-70, -62], [72, -60]], [32, -214]), bd_bone_2: h([[-54, -44], [52, -44]]),
};
/** What to nail boards across. A house without a window has its door done instead. */
export const boarded = (sprite: string): readonly At[] => { const w = HOUSES[sprite]?.win ?? []; return w.length ? w : [[0, -52]]; };
