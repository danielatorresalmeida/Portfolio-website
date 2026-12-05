// Shared geographic axes for the floor compass and astronomical lighting.
// Azimuth is clockwise from geographic north (+Z); east is +X.
export const COMPASS_INNER = 2.16;
export const COMPASS_OUTER = 2.96;
export const COMPASS_SIZE = 1024;
export function directionFromAzimuth(azimuth, altitude = 0) {
    const c = Math.cos(altitude);
    return [c * Math.sin(azimuth), Math.sin(altitude), c * Math.cos(azimuth)];
}
// Canvas top maps to world -Z after Plane/RingGeometry rotates -PI/2.
export function compassPoint(azimuth, radius, size = COMPASS_SIZE) {
    const [x, , z] = directionFromAzimuth(azimuth);
    return [size / 2 + x * radius, size / 2 + z * radius];
}
export function compassLabels(language = 'en') {
    return ['N', 'E', 'S', language === 'pt-PT' ? 'O' : 'W'];
}
export function paintCompass(ctx, language = 'en', size = COMPASS_SIZE) {
    const mid = size / 2, outer = mid * .995, inner = mid * COMPASS_INNER / COMPASS_OUTER;
    const width = outer - inner;
    const point = (a, r) => compassPoint(a, r, size);
    function circle(r, color, weight) {
        ctx.beginPath(); ctx.arc(mid, mid, r, 0, Math.PI * 2);
        ctx.strokeStyle = color; ctx.lineWidth = weight; ctx.stroke();
    }
    function line(a, start, end, color, weight) {
        ctx.beginPath(); ctx.moveTo(...point(a, start)); ctx.lineTo(...point(a, end));
        ctx.strokeStyle = color; ctx.lineWidth = weight; ctx.stroke();
    }
    ctx.save(); ctx.clearRect(0, 0, size, size);
    // Opaque enamel; the geometry itself removes the middle, retaining the TA logo.
    const gradient = ctx.createRadialGradient(mid, mid, inner, mid, mid, outer);
    gradient.addColorStop(0, '#182e26'); gradient.addColorStop(.52, '#294137'); gradient.addColorStop(1, '#172e26');
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, size, size);
    circle(inner + width * .04, '#b79a61', 4);
    circle(inner + width * .10, '#6d654b', 1.5);
    circle(outer - width * .04, '#d7b980', 4);
    circle(outer - width * .10, '#6d654b', 1.5);
    ctx.lineCap = 'round';
    // 32 graduation marks, with the cardinal and intercardinal directions accented.
    for (let i = 0; i < 32; i++) {
        const a = i * Math.PI / 16;
        if (i % 8 === 0) continue;
        if (i % 4 === 0) {
            const r = inner + width * .50, d = width * .065;
            const [x, y] = point(a, r);
            ctx.beginPath(); ctx.moveTo(x, y - d); ctx.lineTo(x + d, y); ctx.lineTo(x, y + d); ctx.lineTo(x - d, y); ctx.closePath();
            ctx.fillStyle = '#b79a61'; ctx.fill();
        } else line(a, outer - width * (i % 2 === 0 ? .27 : .19), outer - width * .13, '#ae9a70', i % 2 === 0 ? 2.5 : 1.4);
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    compassLabels(language).forEach((label, i) => {
        const a = i * Math.PI / 2;
        const [x, y] = point(a, inner + width * .43);
        ctx.fillStyle = i === 0 ? '#f6d99b' : '#f0e7d3';
        ctx.font = `${i === 0 ? 'bold ' : ''}${Math.round(width * .43)}px Georgia, serif`;
        ctx.fillText(label, x, y);
        // A small outward pointing arrow; north is visibly longer.
        const tip = point(a, outer - width * .11);
        const baseRadius = outer - width * (i === 0 ? .33 : .25);
        const left = point(a - .018, baseRadius), right = point(a + .018, baseRadius);
        ctx.beginPath(); ctx.moveTo(...tip); ctx.lineTo(...left); ctx.lineTo(...right); ctx.closePath();
        ctx.fillStyle = i === 0 ? '#e5c27c' : '#b79a61'; ctx.fill();
    });
    ctx.restore();
}
