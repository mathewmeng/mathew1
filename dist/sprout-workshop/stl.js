const maxFaces = 60000;

function readFaces(buffer) {
  const view = new DataView(buffer);
  const count = view.byteLength >= 84 ? view.getUint32(80, true) : 0;
  const faces = [];
  if (count && 84 + count * 50 === view.byteLength) {
    const step = Math.ceil(count / maxFaces);
    for (let i = 0; i < count; i += step) {
      const start = 96 + i * 50;
      faces.push([0, 12, 24].map(offset =>
        [0, 4, 8].map(axis => view.getFloat32(start + offset + axis, true))));
    }
  } else {
    const text = new TextDecoder().decode(buffer);
    const vertices = [...text.matchAll(/\bvertex\s+([^\s]+)\s+([^\s]+)\s+([^\s]+)/gi)];
    const step = 3 * Math.max(1, Math.ceil(vertices.length / (3 * maxFaces)));
    for (let i = 0; i + 2 < vertices.length; i += step) {
      faces.push(vertices.slice(i, i + 3).map(vertex => vertex.slice(1).map(Number)));
    }
  }
  if (!faces.length || faces.some(face => face.some(point => point.some(value => !Number.isFinite(value))))) {
    throw Error("Invalid STL geometry");
  }
  return faces;
}

export function readSTL(buffers) {
  const faces = buffers.flatMap(readFaces);
  const lower = [Infinity, Infinity, Infinity];
  const upper = [-Infinity, -Infinity, -Infinity];
  for (const face of faces) for (const point of face) for (let axis = 0; axis < 3; axis++) {
    lower[axis] = Math.min(lower[axis], point[axis]);
    upper[axis] = Math.max(upper[axis], point[axis]);
  }
  const span = Math.hypot(...upper.map((value, axis) => value - lower[axis]));
  if (!span) throw Error("Empty STL geometry");
  return faces.map(face => face.map(point => point.map((value, axis) =>
    (value - (upper[axis] + lower[axis]) / 2) / span)));
}

export function drawMesh(canvas, faces, angle, color) {
  const context = canvas.getContext("2d");
  const scale = Math.min(canvas.width, canvas.height) * 1.18;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const tilt = 0.16;
  const shades = Array.from({ length: 8 }, (_, level) => "#" + [1, 3, 5].map(offset =>
    Math.round(parseInt(color.slice(offset, offset + 2), 16) * (0.55 + level * .064))
      .toString(16).padStart(2, "0")).join(""));
  const points = faces.map(face => {
    const transformed = face.map(([x, y, z]) => {
      const depth = x * sin + z * cos;
      return [x * cos - z * sin,
        depth * Math.sin(tilt) + y * Math.cos(tilt),
        depth * Math.cos(tilt) - y * Math.sin(tilt)];
    });
    const [a, b, c] = transformed;
    const depth = (a[2] + b[2] + c[2]) / 3;
    const u = b.map((value, i) => value - a[i]);
    const v = c.map((value, i) => value - a[i]);
    const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const magnitude = Math.hypot(...normal);
    const light = magnitude ? Math.abs((-.28 * normal[0] + .36 * normal[1] + .89 * normal[2]) / magnitude) : 0;
    return { transformed, depth, shade: shades[Math.min(7, Math.round(light * 7))] };
  });
  points.sort((a, b) => a.depth - b.depth);
  context.clearRect(0, 0, canvas.width, canvas.height);
  for (const { transformed, shade } of points) {
    context.beginPath();
    transformed.forEach(([x, y], index) => {
      const px = canvas.width / 2 + x * scale;
      const py = canvas.height / 2 - y * scale;
      if (index === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    });
    context.closePath();
    context.fillStyle = context.strokeStyle = shade;
    context.lineWidth = .45;
    context.stroke();
    context.fill();
  }
}
