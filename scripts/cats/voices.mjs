// Keep the feature's three leads. Slip uses the short's own stock voice
// so the seal and Pickles don't share the same recording.
export function castCats(cast) {
  const leads = { smoke: 'am_fenrir', pickles: 'am_michael', tinsel: 'af_bella' }
  for (const [id, member] of Object.entries(cast)) {
    const voice = leads[id] ?? member.voice.voice
    member.voice = { voice, nativeVoice: true, style: {}, speed: 1 }
  }
}
