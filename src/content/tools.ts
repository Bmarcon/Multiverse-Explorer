// Five things to get into places with. Each was somebody’s answer to a door, and each turns out to be some use in a fight.
export type Tool = 'line' | 'coil' | 'fork' | 'phase' | 'hailer';
export interface ToolDef { id: Tool; name: string; icon: number; desc: string; opens: string; fight: string; cost: number; cd: number }
export const TOOLS: Record<Tool, ToolDef> = {
  line: { id: 'line', name: 'Rift Line', icon: 192, desc: 'A hook, forty feet of rope, and somewhere else for the rope to be in the meantime.', opens: 'Crosses gaps between mooring posts.', fight: 'Reels in anything light, or reels you in to anything heavy.', cost: 14, cd: 2.5 },
  coil: { id: 'coil', name: 'Heat Coil', icon: 193, desc: 'Your grandmother’s bed warmer, more or less, if she’d had a grudge.', opens: 'Melts doors of ice.', fight: 'A burst of heat ahead of you. Sets light to things, and turns chill to steam.', cost: 18, cd: 5 },
  fork: { id: 'fork', name: 'Resonance Fork', icon: 195, desc: 'Strike it once, gently, and hold it a long way from your fillings.', opens: 'Shakes crystal apart.', fight: 'One loud note. Shatters what’s chilled, and leaves armour standing open.', cost: 20, cd: 6 },
  phase: { id: 'phase', name: 'Phase Step', icon: 194, desc: 'Half a key. The other half is in the lock, wherever that is.', opens: 'Walks you through walls that were never meant to be doors.', fight: 'For a second and a half nothing can touch you, and you can walk right through them.', cost: 22, cd: 7 },
  hailer: { id: 'hailer', name: 'Hailer', icon: 196, desc: 'A loudhailer with a very old conversation wound up inside it.', opens: 'Talks a veil of silence into leaving.', fight: 'Breaks a hush, and staggers anything made of it.', cost: 18, cd: 6 },
};
/** The order the Citadel teaches them in. */
export const TOOL_LIST: Tool[] = ['line', 'coil', 'fork', 'phase', 'hailer'];
export const isTool = (id: string | null | undefined): id is Tool => !!id && id in TOOLS;
