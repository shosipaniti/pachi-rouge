// The short game cues share the cabinet's master gain. Reel themes retain their
// position between consecutive spins, so short misses don't repeat the intro.
function createRailSound(getEngine, enabled) {
  const samples = new Map(), loading = new Map(), offsets = new Map();
  const reach = 'reach-pulse-rock', counter = 'reach-tension-rock', beat = 60 / 160;
  const jackpot = 'jackpot-rock';
  const themes = ['spin-normal-rock', reach, counter, 'spin-rush', 'rush-final', jackpot];
  const effects = ['launch', 'pin-taps', 'ball-return', 'dawn-alert', 'abyss-alert', 'lever', 'dawn-call', 'abyss-call', 'combo', 'express-relay', 'outage', 'next-stop', 'gold-signal', 'rewind', 'heartbeat', 'pocket', 'drain', 'signal', 'relay', 'reach-arrival', 'reach-release',
    'stop', 'step', 'depart', 'lock', 'prompt', 'award', 'collect', 'shop', 'vibration', 'ui', 'jackpot-siren'];
  const updated = new Set(['spin-normal-rock', 'spin-rush', jackpot, 'reach-arrival', 'award', 'jackpot-siren']);
  const remixed = new Set(['launch', 'pocket', 'stop', 'lock', 'signal', 'dawn-alert', 'abyss-alert', 'relay', 'jackpot-siren']);
  // Seconds of headroom for the opening transient. Routine shots never duck the music.
  const accents = {signal:.54, 'dawn-alert':.54, 'abyss-alert':.54, 'gold-signal':.52,
    'dawn-call':.4, 'abyss-call':.4, lock:.3, relay:.32, 'jackpot-siren':.89};
  let idleTimer, musicBus, duckUntil = 0;
  let engine, desired = null, music = null, intensity = 0;

  function load(name) {
    if (samples.has(name)) return Promise.resolve(samples.get(name));
    if (!loading.has(name)) {
      const version = remixed.has(name) ? 13 : updated.has(name) ? 12 : 10;
      const job = fetch('./assets/sound/' + name + '.mp3?v=' + version).then(response => {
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
  function position(track, when) {
    return (track.offset + Math.max(0, when - track.start)) % track.source.buffer.duration;
  }
  function halt(fade = .06) {
    if (!music) return;
    const now = engine.context.currentTime;
    offsets.set(music.name, position(music, now));
    for (const {source, gain} of music.layers) {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, fade / 4);
      source.stop(now + fade);
    }
    music = null;
  }
  // Both reach layers and any crossfade share the same envelope. Re-triggering
  // extends the dip without restarting a track or changing its tension setting.
  function duck(seconds) {
    if (!musicBus || !audible()) return;
    const now = engine.context.currentTime;
    duckUntil = Math.max(duckUntil, now + seconds);
    const level = musicBus.gain;
    level.cancelScheduledValues(now);
    level.setTargetAtTime(.60, now, .018);
    level.setTargetAtTime(1, duckUntil, .16);
  }
  function loop(buffer, volume, when, offset) {
    const {context} = engine;
    const source = context.createBufferSource(), gain = context.createGain();
    source.buffer = buffer;
    source.loop = true;
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(volume, when, .033);
    source.connect(gain).connect(musicBus);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
    source.start(when, offset % buffer.duration);
    return {source, gain};
  }
  async function sync() {
    const name = desired;
    if (!name || !audible()) { halt(name ? .06 : .22); return; }
    if (music?.name === name) return;
    const [buffer, extra] = await Promise.all([load(name), name === reach ? load(counter) : null]);
    if (!buffer || desired !== name || music?.name === name || !audible()) return;
    const now = engine.context.currentTime;
    let offset = offsets.get(name) || 0;
    if (name === reach && music) {
      const bar = 4 * 60 / (['spin-rush', 'rush-final'].includes(music.name) ? 172 : 160);
      offset = (position(music, now) % bar) / bar * 4 * beat;
    }
    halt(.24);
    const volume = name === 'spin-normal-rock' ? .24 : [jackpot, 'spin-rush', 'rush-final'].includes(name) ? .28 : .31;
    const base = loop(buffer, volume, now, offset);
    const layers = [base];
    if (extra) layers.push(loop(extra, intensity * .35, now, offset));
    music = {source:base.source, layers, offset, start:now, name};
  }
  function tension(value) {
    intensity = value;
    const layer = music?.layers[1];
    if (layer) layer.gain.gain.setTargetAtTime(value * .35, engine.context.currentTime, .07);
  }
  function theme(name) {
    clearTimeout(idleTimer);
    idleTimer = undefined;
    if (desired !== name && (name === reach || name === jackpot)) offsets.delete(name);
    desired = name;
    sync();
  }
  // The game calls this only once the last result, hold and ball have cleared.
  // Leave the playing loop intact until the next shot or the end of the minute.
  function idle() {
    if (!desired || idleTimer !== undefined) return;
    idleTimer = setTimeout(() => {
      idleTimer = undefined;
      desired = null;
      halt(1.2);
    }, 60000);
  }
  function resolveReach(won) {
    tension(0);
    if (!audible() || music?.name !== reach) return;
    const now = engine.context.currentTime, grid = beat / 4;
    const delay = (grid - position(music, now) % grid) % grid;
    cue(won ? 'reach-arrival' : 'reach-release', .72, 1, 0, delay);
  }
  function prepare() {
    if (!enabled()) return;
    engine = getEngine();
    if (!engine) return;
    if (!musicBus) {
      musicBus = engine.context.createGain();
      musicBus.connect(engine.bus);
    }
    if (engine.context.state === 'suspended') engine.context.resume().then(sync).catch(() => {});
    for (const name of [...effects, ...themes]) load(name);
    sync();
  }
  function cue(name, volume = .65, pitch = 1, pan = 0, delay = 0) {
    if (!engine || !enabled() || document.hidden) return;
    const buffer = samples.get(name);
    if (!buffer || !audible()) {
      // Never play a late launch over the first pin contact.
      if (name === 'launch') {
        const fired = performance.now();
        load(name).then(sample => {
          if (sample && audible() && performance.now() - fired < 85)
            playSample(sample, volume, pitch, pan, 0);
        });
      }
      return;
    }
    if (accents[name]) duck(accents[name]);
    playSample(buffer, volume, pitch, pan, delay);
  }
  function pinTap(speed, x, variant) {
    const buffer = samples.get('pin-taps');
    if (!buffer || !audible()) return;
    // Three distinct impacts, each in a 100 ms slot with a silent tail.
    const volume = .26 + .43 * Math.min(1, speed / 245);
    const pan = Math.max(-.62, Math.min(.62, (x - 280) / 310));
    playSample(buffer, volume, .94 + (variant % 11) * .012, pan, 0, (variant % 3) * .1, .1);
  }
  function combo(index) {
    if (!audible()) return;
    const buffer = samples.get('combo');
    if (!buffer) return cue('award', .71);
    // One bar per cue at 160 BPM. The three rainbow phrases alternate after gold.
    // Silver releases before the half-bar RUSH bonus hands off to the next item.
    const bar = beat * 4;
    const slot = index < 3 ? index : 3 + (index - 3) % 3;
    playSample(buffer, .71, 1, 0, 0, slot * bar, slot === 0 ? bar / 2 : bar - .025);
  }
  function playSample(buffer, volume, pitch, pan, delay, ...region) {
    const {context, bus} = engine;
    const source = context.createBufferSource(), gain = context.createGain();
    source.buffer = buffer; source.playbackRate.value = pitch; gain.gain.value = volume;
    source.connect(gain);
    const stereo = context.createStereoPanner ? context.createStereoPanner() : null;
    if (stereo) { stereo.pan.value = pan; gain.connect(stereo).connect(bus); }
    else gain.connect(bus);
    source.onended = () => { source.disconnect(); gain.disconnect(); stereo?.disconnect(); };
    source.start(context.currentTime + delay, ...region);
  }
  return {prepare, cue, pinTap, combo, duck, sync, theme, idle, tension, resolveReach};
}
