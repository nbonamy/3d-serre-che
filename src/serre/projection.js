// Look across the Guisane from the north-east. Share the oblique projection
// between the illustrated relief reference and every interactive line.
export function panorama(e, n, z) {
  const east = -0.76 * e + 0.65 * n
  const depth = -0.65 * e - 0.76 * n
  return [(east + 6950) / 15000, (4530 - 0.8 * depth - 1.4 * (z - 1300)) / 8480]
}
