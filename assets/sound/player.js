// The short game cues share the cabinet's master gain. Reel themes retain their
// position between consecutive spins, so short misses don't repeat the intro.
function createRailSound(getEngine, enabled) {
  const samples = new Map(), loading = new Map(), offsets = new Map();
  const themes = ['spin-normal', 'spin-reach', 'spin-rush'];
  const effects = ['launch', 'pin', 'pocket', 'drain', 'signal', 'relay'];
  let engine, desired = null, music = null, lastPin = -1;

  function load(name) {
    if (samples.has(name)) return Promise.resolve(samples.get(name));
    if (!loading.has(name)) {
      const job = fetch('./assets/sound/' + name + '.mp3').then(response => {
        if (!response.ok) throw new Error('Audio unavailable');
        return response.arrayBuffer();
      }).then(bytes => engine.context.decodeAudioData(bytes)).then(buffer => {
        samples.set(name, buffer);
        return buffer;
      }).catch(() => null).finally(() => loading.delete(name));
      loading.set(name, job);
    }
    return loading.get(name);
  }
  function audible() {
    return engine && enabled() && !document.hidden && engine.context.state === 'running';
  }
  function halt() {
    if (!music) return;
    const {source, gain, start, offset, name} = music;
    const now = engine.context.currentTime;
    offsets.set(name, (offset + now - start) % source.buffer.duration);
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0, now, .015);
    source.stop(now + .075);
    music = null;
  }
  async function sync() {
    if (music && (!audible() || music.name !== desired)) halt();
    const name = desired;
    if (!name || music || !audible()) return;
    const buffer = await load(name);
    if (!buffer || music || desired !== name || !audible()) return;
    const {context, bus} = engine, now = context.currentTime;
    const source = context.createBufferSource(), gain = context.createGain();
    const offset = offsets.get(name) || 0;
    source.buffer = buffer;
    source.loop = true;
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(name === 'spin-rush' ? .40 : .31, now, .035);
    source.connect(gain).connect(bus);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
    source.start(now, offset);
    music = {name, source, gain, offset, start:now};
  }
  function prepare() {
    if (!enabled()) return;
    engine = getEngine();
    if (!engine) return;
    if (engine.context.state === 'suspended') engine.context.resume().then(sync).catch(() => {});
    for (const name of [...effects, ...themes]) load(name);
    sync();
  }
  function cue(name, volume = .65, pitch = 1, pan = 0) {
    if (!engine || !enabled() || document.hidden) return;
    const buffer = samples.get(name);
    if (!buffer || !audible()) {
      // Give a cold first shot an immediate mechanical attack during audio unlock.
      if (name === 'launch') {
        const {context, bus} = engine, now = context.currentTime;
        const spring = context.createOscillator(), hit = context.createGain();
        spring.type = 'triangle';
        spring.frequency.setValueAtTime(1150, now);
        spring.frequency.exponentialRampToValueAtTime(190, now + .028);
        hit.gain.setValueAtTime(.13, now);
        hit.gain.exponentialRampToValueAtTime(.0001, now + .052);
        spring.connect(hit).connect(bus);
        spring.onended = () => { spring.disconnect(); hit.disconnect(); };
        spring.start(now); spring.stop(now + .055);
      }
      return;
    }
    const {context, bus} = engine, now = context.currentTime;
    if (name === 'pin') {
      if (now - lastPin < .036) return;
      lastPin = now;
    }
    const source = context.createBufferSource(), gain = context.createGain();
    source.buffer = buffer; source.playbackRate.value = pitch; gain.gain.value = volume;
    source.connect(gain);
    const stereo = context.createStereoPanner ? context.createStereoPanner() : null;
    if (stereo) { stereo.pan.value = pan; gain.connect(stereo).connect(bus); }
    else gain.connect(bus);
    source.onended = () => { source.disconnect(); gain.disconnect(); stereo?.disconnect(); };
    source.start();
  }
  return {prepare, cue, sync, theme(name) {desired = name; sync();}};
}
