// What's coming out of the radio at this moment, for whoever draws it.
export interface Shown { id: number; name: string; town: string; portrait: string; hue: number; t: string; old: boolean }
/** Three places for somebody to talk. They stay put, so nobody's words jump about while you're reading them. */
export const LANES = 3;
export const air: { on: boolean; lanes: (Shown | null)[] } = { on: false, lanes: [null, null, null] };
