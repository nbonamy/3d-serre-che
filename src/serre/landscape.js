// Invert the spacing in tools/serre/landscape.py. Keep the 4 m valley
// and the whole Alpine horizon on a single texture sampler.
export function textureAxis([, , size, limit, curve]) {
  return (distance) => {
    const far = Math.abs(distance) - limit
    const u = far > 0 ? Math.sign(distance) * (limit + far * curve / (curve + far)) : distance
    return 0.5 + u / size
  }
}

// Break up the baked 4 m snow line on the faces seen from the passes.
// Both textures are already bound. Keep the landscape in the first
// mapped slot (surfaceMap0) so HDR stays within the sampler limit.
export function mountainFaces(materials) {
  materials.surfaces.unshift({ id: 28, texture: 'landscape', roughness: 0.89 })
  materials.shader = { fragment: `
    bool shadeSurface(float id, vec3 p, vec3 n, vec3 eye, vec3 tint, vec2 uv, out vec3 rgb) {
      #ifndef CLIFF_MAP
        return false;
      #else
        if (id!=28. || p.y<2110. || n.y>.97) return false;
        float range=length(p-cameraPosition);
        if (range>3200.) return false;
        vec3 base=texture(surfaceMap0,uv).rgb;
        float amount=smoothstep(2110.,2250.,p.y)*(1.-smoothstep(.85,.97,n.y))*
                     (1.-smoothstep(1300.,3200.,range));
        // Fractures follow the rock beds, with smaller snow pockets in their lee.
        vec2 bed=vec2(dot(p.xz,vec2(.79,.61)),p.y*.94+p.z*.22-p.x*.17);
        float ribs=noise(bed*vec2(.085,.14))-.5;
        float split=noise((p.xz+vec2(p.y*.35,p.y*.27))*.43)-.5;
        vec2 crag=mat2(.72,.69,-.69,.72)*p.xz;
        float grain=texture(cliffMap,crag*vec2(.027,.04)+vec2(0.,p.y*.014)).g-.37;
        float cover=base.g+.20*(n.y-.78)+.39*ribs+.31*split+.47*grain;
        vec3 rock=vec3(.09,.087,.085)*(.98+1.5*grain+.65*ribs);
        vec3 snow=vec3(.86,.91,.99)*clamp(.65+.45*base.g+.17*grain,.1,1.1);
        vec3 paint=mix(rock,snow,smoothstep(.058,.17,cover));
        vec3 colour=tint*mix(base,paint,amount);
        // Match the surrounding terrain outside the local shadow map.
        float sky=.645+.355*n.y;
        #ifdef SURFACE_HDR
          rgb=colour*skyTint*.44*sky+sunlight*brdf(n,eye,sun,colour,vec3(.04),.89);
        #else
          float light=max(0.,dot(n,sun));
          rgb=colour*(vec3(.09)+skyTint*(.29+.12*n.y+.32*light))*sky;
        #endif
        return true;
      #endif
    }` }
}

// Signed coverage, positive for a street and negative for a stream. Only
// occupied 128 m tiles are present. The height field is completely separate.
export function valleyFloor(bytes) {
  const stride = 4 + 64 * 64
  if (bytes.length % stride) throw Error('Invalid valley tile length')
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const tiles = new Map()
  for (let i = 0; i < bytes.length; i += stride) {
    const key = view.getInt16(i, true) * 65536 + view.getInt16(i + 2, true)
    tiles.set(key, bytes.subarray(i + 4, i + stride))
  }
  function pixel(i, j) {
    const tile = tiles.get((i >> 6) * 65536 + (j >> 6))
    if (!tile) return 0
    const value = tile[(i & 63) + (j & 63) * 64]
    return value < 128 ? value : 128 - value
  }
  return (e, n) => {
    const u = e * 0.5 - 0.5,
      v = n * 0.5 - 0.5
    const i = Math.floor(u),
      j = Math.floor(v)
    const a = u - i,
      b = v - j
    const left = pixel(i, j),
      right = pixel(i + 1, j)
    const up = pixel(i, j + 1),
      top = pixel(i + 1, j + 1)
    return ((1 - b) * ((1 - a) * left + a * right) + b * ((1 - a) * up + a * top)) / 127
  }
}
