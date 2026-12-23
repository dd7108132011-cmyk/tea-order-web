/**
 * 音效合成模組 (Web Audio API)
 * 零外部音訊依賴，全程以原生振盪器與包絡線程式化合成扁平輕快音效
 */
(function (ns) {
  'use strict';

  function SoundEngine(isMutedFn) {
    this.ctx = null;
    this.isMutedFn = typeof isMutedFn === 'function' ? isMutedFn : function () { return false; };
  }

  SoundEngine.prototype._ensureContext = function () {
    if (this.isMutedFn()) return null;
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(function () {});
    }
    return this.ctx;
  };

  SoundEngine.prototype._playTone = function (freq, duration, type, volume, delay, endFreq) {
    var ctx = this._ensureContext();
    if (!ctx) return;

    var startTime = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();

    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration);
    }

    var peak = volume || 0.08;
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  };

  SoundEngine.prototype.playClick = function () {
    this._playTone(620, 0.055, 'triangle', 0.06, 0, 780);
  };

  SoundEngine.prototype.playOption = function () {
    this._playTone(520, 0.06, 'sine', 0.065, 0, 580);
  };

  SoundEngine.prototype.playAddCart = function () {
    this._playTone(523.25, 0.09, 'triangle', 0.08, 0);
    this._playTone(659.25, 0.09, 'triangle', 0.08, 0.06);
    this._playTone(783.99, 0.14, 'triangle', 0.09, 0.12);
  };

  SoundEngine.prototype.playRemove = function () {
    this._playTone(440, 0.08, 'sine', 0.07, 0, 320);
    this._playTone(310, 0.10, 'sine', 0.06, 0.06, 240);
  };

  SoundEngine.prototype.playError = function () {
    this._playTone(220, 0.11, 'sawtooth', 0.05, 0, 180);
    this._playTone(185, 0.14, 'sawtooth', 0.05, 0.12, 150);
  };

  SoundEngine.prototype.playSuccess = function () {
    var notes = [523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < notes.length; i++) {
      this._playTone(notes[i], 0.18, 'triangle', 0.09, i * 0.075);
    }
  };

  ns.SoundEngine = SoundEngine;
})(window.TeaOrder = window.TeaOrder || {});
