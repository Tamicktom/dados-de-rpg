/**
 * Interior bounds for clamping dice drag. Keep in sync with `src/components/scene.tsx`:
 * walls at x/z ±25 with 50×50 planes; floor rigid body at y = -10 with cuboid half-height 0.5
 * (top surface y = -9.5); walls centered at y = 15 with height 50 (top y ≈ 40).
 */
export const PLAY_AREA_MARGIN = 2.5;

const WALL_HALF_SPAN = 50;
const FLOOR_SURFACE_Y = -9.5;
const WALL_TOP_Y = 70;

export const PLAY_AREA_MIN_X = -WALL_HALF_SPAN + PLAY_AREA_MARGIN;
export const PLAY_AREA_MAX_X = WALL_HALF_SPAN - PLAY_AREA_MARGIN;
export const PLAY_AREA_MIN_Z = -WALL_HALF_SPAN + PLAY_AREA_MARGIN;
export const PLAY_AREA_MAX_Z = WALL_HALF_SPAN - PLAY_AREA_MARGIN;
export const PLAY_AREA_MIN_Y = FLOOR_SURFACE_Y + PLAY_AREA_MARGIN;
export const PLAY_AREA_MAX_Y = WALL_TOP_Y - PLAY_AREA_MARGIN;

export function clampPlayAreaXZ(x: number, z: number) {
    const cx = Math.min(PLAY_AREA_MAX_X, Math.max(PLAY_AREA_MIN_X, x));
    const cz = Math.min(PLAY_AREA_MAX_Z, Math.max(PLAY_AREA_MIN_Z, z));
    return { x: cx, z: cz };
}

export function clampPlayAreaY(y: number) {
    return Math.min(PLAY_AREA_MAX_Y, Math.max(PLAY_AREA_MIN_Y, y));
}

export function clampPlayAreaPosition(x: number, y: number, z: number) {
    return {
        x: Math.min(PLAY_AREA_MAX_X, Math.max(PLAY_AREA_MIN_X, x)),
        y: Math.min(PLAY_AREA_MAX_Y, Math.max(PLAY_AREA_MIN_Y, y)),
        z: Math.min(PLAY_AREA_MAX_Z, Math.max(PLAY_AREA_MIN_Z, z)),
    };
}
