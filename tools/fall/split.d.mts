export interface Piece { id: string; kind: string }
export interface Joint { a: string; b: string; type: string }
export interface City { pieces: Piece[]; joints?: Joint[]; seam?: string[] }
export function houseOf(id: string, houses: readonly string[]): string | null;
export function shared(city: City, houses: readonly string[]): Joint[];
export function starred(city: City): City;
export function split(city: City, houses: readonly string[]): Record<string, City & { name: string; joints: Joint[] }>;
