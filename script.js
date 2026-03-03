(function () {
  'use strict';

  const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

  function playKick() {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.frequency.setValueAtTime(150, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
    osc.type = 'sine';
    gain.gain.setValueAtTime(1, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + 0.4);
  }

  function playSnare() {
    const noise = audioCtx.createBufferSource();
    const noiseBuffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.2, audioCtx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = noiseBuffer;
    const noiseFilter = audioCtx.createBiquadFilter();
    noiseFilter.type = 'highpass';
    noiseFilter.frequency.value = 1000;
    noise.connect(noiseFilter);
    const noiseGain = audioCtx.createGain();
    noiseFilter.connect(noiseGain);
    noiseGain.connect(audioCtx.destination);
    noiseGain.gain.setValueAtTime(0.4, audioCtx.currentTime);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
    noise.start(audioCtx.currentTime);
    noise.stop(audioCtx.currentTime + 0.2);
    const osc = audioCtx.createOscillator();
    const oscGain = audioCtx.createGain();
    osc.connect(oscGain);
    oscGain.connect(audioCtx.destination);
    osc.frequency.setValueAtTime(180, audioCtx.currentTime);
    osc.type = 'triangle';
    oscGain.gain.setValueAtTime(0.3, audioCtx.currentTime);
    oscGain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + 0.1);
  }

  function playTom(freq) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(50, audioCtx.currentTime + 0.25);
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.6, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.25);
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + 0.25);
  }

  function playHat(decay, type) {
    const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate * decay, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    }
    const source = audioCtx.createBufferSource();
    source.buffer = buffer;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 7000;
    source.connect(filter);
    const gain = audioCtx.createGain();
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    gain.gain.setValueAtTime(type === 'open' ? 0.2 : 0.25, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + decay);
    source.start(audioCtx.currentTime);
    source.stop(audioCtx.currentTime + decay);
  }

  const sounds = {
    kick: playKick,
    snare: playSnare,
    'tom-low': () => playTom(120),
    'tom-high': () => playTom(200),
    'hat-open': () => playHat(0.15, 'open'),
    'hat-closed': () => playHat(0.05, 'closed'),
  };

  const keyMap = {
    ' ': 'kick',
    s: 'snare',
    t: 'tom-low',
    y: 'tom-high',
    h: 'hat-open',
    j: 'hat-closed',
  };

  /* Waveform visualizer */
  const canvas = document.getElementById('waveform');
  const ctx = canvas.getContext('2d');
  let animationId;
  let peaks = [];
  const PEAK_DECAY = 0.92;
  const PEAK_COUNT = 64;

  function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    for (let i = 0; i < PEAK_COUNT; i++) if (peaks[i] === undefined) peaks[i] = 0;
  }

  function triggerWaveform() {
    for (let i = 0; i < PEAK_COUNT; i++) {
      peaks[i] = Math.max(peaks[i] || 0, 0.4 + Math.random() * 0.6);
    }
  }

  function drawWaveform() {
    const w = canvas.getBoundingClientRect().width;
    const h = canvas.getBoundingClientRect().height;
    ctx.clearRect(0, 0, w, h);
    const barWidth = w / PEAK_COUNT;
    const centerY = h / 2;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    for (let i = 0; i < PEAK_COUNT; i++) {
      const x = i * barWidth + barWidth * 0.1;
      const barW = barWidth * 0.8;
      const barH = (peaks[i] || 0) * centerY * 0.9;
      ctx.fillRect(x, centerY - barH, barW, barH * 2);
      peaks[i] = (peaks[i] || 0) * PEAK_DECAY;
    }
    animationId = requestAnimationFrame(drawWaveform);
  }

  function initWaveform() {
    for (let i = 0; i < PEAK_COUNT; i++) peaks[i] = 0;
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    drawWaveform();
  }

  function playSound(soundId) {
    const fn = sounds[soundId];
    if (fn) {
      fn();
      triggerWaveform();
    }
  }

  function onPadActivate(btn) {
    const soundId = btn.getAttribute('data-sound');
    if (!soundId) return;
    playSound(soundId);
    btn.classList.add('pressed');
    setTimeout(() => btn.classList.remove('pressed'), 120);
  }

  document.querySelectorAll('.drum-pad').forEach(function (btn) {
    btn.addEventListener('click', function () {
      onPadActivate(btn);
    });
    btn.addEventListener('keydown', function (e) {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        onPadActivate(btn);
      }
    });
  });

  document.addEventListener('keydown', function (e) {
    const soundId = keyMap[e.key.toLowerCase()];
    if (soundId && !e.repeat) {
      e.preventDefault();
      playSound(soundId);
      triggerWaveform();
      const btn = document.querySelector('.drum-pad[data-sound="' + soundId + '"]');
      if (btn) {
        btn.classList.add('pressed');
        setTimeout(function () { btn.classList.remove('pressed'); }, 120);
      }
    }
  });

  initWaveform();
})();
