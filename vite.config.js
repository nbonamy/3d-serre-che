export default {
  resolve: { dedupe: ['three'] },
  server: { proxy: { '/3d-games/api': 'http://127.0.0.1:8787' } },
}
