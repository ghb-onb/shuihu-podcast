/* ============================================================
   齐博士读《水浒传》 · 交互脚本
   1) 自建音频播放器   2) 顶栏吸顶状态   3) 文章阅读进度
   ============================================================ */

(function () {
  'use strict';

  /* ---------- 小工具 ---------- */

  function fmt(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec % 60);
    return (m < 10 ? '0' + m : m) + ':' + (s < 10 ? '0' + s : s);
  }

  /* ---------- 音频播放器 ---------- */

  var players = [];

  function initPlayer(el) {
    var src = el.getAttribute('data-src');
    if (!src) return;

    var btn = el.querySelector('.pl-btn');
    var track = el.querySelector('.pl-track');
    var fill = el.querySelector('.pl-fill');
    var knob = el.querySelector('.pl-knob');
    var timeEl = el.querySelector('.pl-time');
    var fallbackDuration = parseFloat(el.getAttribute('data-duration')) || 0;

    if (!btn || !track) return;

    var audio = new Audio();
    audio.preload = 'metadata';
    audio.src = src;

    /* 期望状态由点击与事件共同维护，避免缓冲期间 audio.paused 抖动导致重复切换 */
    var playing = false;
    var dragging = false;
    var pendingRatio = null;

    var api = {
      audio: audio,
      pause: function () {
        if (!playing) {
          audio.pause();
          return;
        }
        playing = false;
        audio.pause();
        render();
      }
    };

    function total() {
      if (isFinite(audio.duration) && audio.duration > 0) return audio.duration;
      return fallbackDuration;
    }

    function render() {
      el.classList.toggle('is-playing', playing);
      btn.setAttribute('aria-label', playing ? '暂停' : '播放');
    }

    function paint() {
      if (dragging) return;
      var d = total();
      var ratio = d > 0 ? audio.currentTime / d : 0;
      ratio = Math.max(0, Math.min(1, ratio));
      fill.style.width = (ratio * 100) + '%';
      knob.style.left = (ratio * 100) + '%';
      timeEl.textContent = fmt(audio.currentTime) + ' / ' + fmt(d);
      track.setAttribute('aria-valuenow', Math.round(ratio * 100));
      track.setAttribute('aria-valuetext', fmt(audio.currentTime));
    }

    function toggle() {
      if (playing) {
        playing = false;
        audio.pause();
        render();
        return;
      }
      players.forEach(function (p) {
        if (p !== api) p.pause();
      });
      playing = true;
      render();
      var p = audio.play();
      if (p && p.catch) {
        p.catch(function () {
          playing = false;
          render();
        });
      }
    }

    btn.addEventListener('click', toggle);

    audio.addEventListener('play', function () {
      playing = true;
      render();
      paint();
    });
    audio.addEventListener('pause', function () {
      playing = false;
      render();
    });
    audio.addEventListener('ended', function () {
      playing = false;
      render();
      audio.currentTime = 0;
      paint();
    });
    audio.addEventListener('timeupdate', paint);
    audio.addEventListener('durationchange', paint);
    audio.addEventListener('loadedmetadata', function () {
      if (pendingRatio !== null) {
        var r = pendingRatio;
        pendingRatio = null;
        audio.currentTime = r * total();
      }
      paint();
    });

    /* 拖动 / 点击进度条 */
    function ratioFromX(clientX) {
      var rect = track.getBoundingClientRect();
      if (!rect.width) return 0;
      return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    }

    function preview(ratio) {
      fill.style.width = (ratio * 100) + '%';
      knob.style.left = (ratio * 100) + '%';
      timeEl.textContent = fmt(ratio * total()) + ' / ' + fmt(total());
      track.setAttribute('aria-valuenow', Math.round(ratio * 100));
    }

    function seekTo(clientX) {
      var ratio = ratioFromX(clientX);
      preview(ratio);
      var d = total();
      if (d <= 0) return;
      if (audio.readyState === 0) {
        /* 还没加载元数据，先记下来，等 loadedmetadata 再落位 */
        pendingRatio = ratio;
        audio.load();
      } else {
        audio.currentTime = ratio * d;
      }
    }

    track.addEventListener('pointerdown', function (e) {
      dragging = true;
      if (track.setPointerCapture) {
        try { track.setPointerCapture(e.pointerId); } catch (err) { /* 忽略不支持的环境 */ }
      }
      seekTo(e.clientX);
      e.preventDefault();
    });

    track.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      seekTo(e.clientX);
    });

    function endDrag() {
      if (!dragging) return;
      dragging = false;
      paint();
    }

    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);

    track.addEventListener('keydown', function (e) {
      var step = e.shiftKey ? 30 : 5;
      if (e.key === 'ArrowRight') {
        audio.currentTime = Math.min(total(), audio.currentTime + step);
        paint();
        e.preventDefault();
      } else if (e.key === 'ArrowLeft') {
        audio.currentTime = Math.max(0, audio.currentTime - step);
        paint();
        e.preventDefault();
      } else if (e.key === ' ' || e.key === 'Enter') {
        toggle();
        e.preventDefault();
      }
    });

    render();
    paint();
    players.push(api);
  }

  /* ---------- 顶栏吸顶 ---------- */

  function initTopbar() {
    var bar = document.querySelector('.topbar');
    if (!bar) return;
    var onScroll = function () {
      bar.classList.toggle('is-stuck', window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- 阅读进度 ---------- */

  function initReadProgress() {
    var barEl = document.querySelector('.read-progress');
    if (!barEl) return;
    var onScroll = function () {
      var doc = document.documentElement;
      var max = doc.scrollHeight - doc.clientHeight;
      var ratio = max > 0 ? doc.scrollTop / max : 0;
      barEl.style.width = (Math.max(0, Math.min(1, ratio)) * 100) + '%';
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
  }

  /* ---------- 启动 ---------- */

  function boot() {
    var nodes = document.querySelectorAll('.player');
    for (var i = 0; i < nodes.length; i++) initPlayer(nodes[i]);
    initTopbar();
    initReadProgress();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
