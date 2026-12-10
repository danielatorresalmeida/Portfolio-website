// Orthographic navigation on the horizontal world plane. Camera height and
// distance must match the offset used by createWorld's camera.lookAt().
export const CAMERA_HEIGHT = 23;
export const CAMERA_DISTANCE = 24;
export const MIN_ZOOM = .45;
export const MAX_ZOOM = 10;
export const PAN_LIMIT = 18;
const elevationSin = CAMERA_HEIGHT / Math.hypot(CAMERA_HEIGHT, CAMERA_DISTANCE);
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
export const clampZoom = z => clamp(z, MIN_ZOOM, MAX_ZOOM);

// Offsets are measured in unzoomed orthographic units, with +y up.
// A horizontal translation gives the same screen displacement at any height.
export function moveView({x, z, zoom, angle}, before, after, factor = 1) {
    const nextZoom = clampZoom(zoom * factor);
    const right = before.x / zoom - after.x / nextZoom;
    const forward = (before.y / zoom - after.y / nextZoom) / elevationSin;
    const c = Math.cos(angle), s = Math.sin(angle);
    return {
        x: clamp(x + c * right - s * forward, -PAN_LIMIT, PAN_LIMIT),
        z: clamp(z - s * right - c * forward, -PAN_LIMIT, PAN_LIMIT),
        zoom: nextZoom
    };
}

export function screenOffset(clientX, clientY, rect, width, height) {
    if (!(rect.width > 0 && rect.height > 0)) return null;
    return { x: ((clientX - rect.left) / rect.width - .5) * width,
        y: (.5 - (clientY - rect.top) / rect.height) * height };
}

// Resolve the gesture at press time so changing modifiers mid-drag cannot
// unexpectedly switch modes. Only an ordinary primary click can pick a project.
export function navigationMode(value) { return value === 'orbit' ? 'orbit' : 'pan'; }
export function pointerGesture(pointerType, button, shiftKey = false, mode = 'pan') {
    const primaryPan = navigationMode(mode) === 'pan';
    if (pointerType === 'touch') return { pan: primaryPan, pick: true };
    if (![0, 1, 2].includes(button)) return null;
    return { pan: button === 1 || (button === 2 ? !primaryPan : primaryPan !== !!shiftKey), pick: button === 0 && !shiftKey };
}
// Signed, wrapped change in angle for a two-finger twist.
export function twistDelta(beforeX, beforeY, afterX, afterY) {
    if (Math.min(Math.hypot(beforeX,beforeY), Math.hypot(afterX,afterY)) < 24) return 0;
    const delta = Math.atan2(afterY,afterX) - Math.atan2(beforeY,beforeX);
    return Math.atan2(Math.sin(delta),Math.cos(delta));
}
