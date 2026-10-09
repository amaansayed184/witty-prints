import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { SHOWN_KEY } from './shouldShow';
import './VideoPreloader.css';

// Video preloader: the festival's theme video plays full screen while the site loads,
// then dissolves into the page.
//
// The full-screen element (#wp-preboot: background colour, poster picture and the
// <video> itself) is built by index.html's inline script, so the video starts
// downloading and playing at the very first moment. This component adopts that
// element (it never moves or restarts the video), adds the Skip button, decides when
// to finish, and drives the dissolve. `config.readyImages` are the homepage banner(s)
// under the overlay: it will not lift until they have decoded, so it never uncovers a
// half-painted page. Mounted by ./Preloader.jsx; `onDone` tells it to unmount.
//
// Normal: the video plays until just before it fades to black -> the dissolve starts
//   DISSOLVE_BEFORE_END_S before its last frame, on a still-bright frame, so there is no
//   black screen between the video and the site.
// No video (reduced motion, Save-Data / 2G, autoplay blocked, or the file fails): the
//   poster picture stays up for STILL_MS, then the same dissolve.
// Never traps anyone: a tap/key/Skip button ends it; HARD_CAP_MS is the absolute limit.

// This video holds full brightness until ~6.7s of its 8s, then fades to black. The dissolve
// into the site must start while it is still bright, or the visitor sees a black screen
// and then the site. (If the video file is replaced, re-check where its fade-out starts.)
const DISSOLVE_BEFORE_END_S = 1.45;
// 'alpha' mode (phones): the video is a WebM with a transparency channel that fades itself out
// from ~6.5s of 8s, so the live site shows through it. Nothing else fades: the page is released
// a touch before that, and the overlay is simply removed when the video ends.
const ALPHA_RELEASE_S = 6.2;
const START_WATCHDOG_MS = 9000;   // video still has not started (slow connection) -> poster only
const STILL_MS = 2200;            // how long the poster alone is shown
const HARD_CAP_MS = 14000;        // absolute limit, whatever happens
const SKIP_AFTER_MS = 1200;       // a tap/key may skip, but not by accident in the first moments
const DISSOLVE_MS = 800;
const REMOVE_AFTER_MS = 900;
const SKIP_FADE_MS = 300;

function markShown() {
  try { sessionStorage.setItem(SHOWN_KEY, '1'); } catch { /* private mode */ }
}

export default function VideoPreloader({ config, onDone }) {
  // Looked up (not held in state): it is a DOM node owned by index.html that this
  // component adopts, drives and finally removes.
  const portalTarget = typeof document === 'undefined' ? null : document.getElementById('wp-preboot');
  const skipBtn = useRef(null);

  useEffect(() => {
    const boot = document.getElementById('wp-preboot');
    if (!boot) { onDone(); return undefined; }   // nothing to adopt (should not happen)

    const html = document.documentElement;
    markShown();
    const prevOverflow = html.style.overflow;
    html.style.overflow = 'hidden';
    html.classList.add('wp-preloading');

    const video = boot.querySelector('video');
    const mountedAt = performance.now();
    const timers = new Set();
    const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
    let released = false, removed = false, fin = false;
    let mediaDone = false;       // set when the video has (nearly) ended, or the poster-only timer below has run out
    // The video usually began playing before this component mounted (index.html starts
    // it), so its 'playing' event has already fired: read its current state instead.
    const isPlaying = () => Boolean(video) && !video.paused && video.currentTime > 0;
    let started = isPlaying();

    // The element that is the overlay.
    boot.style.willChange = 'opacity, transform';
    boot.style.transform = 'scale(1)';
    boot.style.transition = `opacity ${DISSOLVE_MS}ms cubic-bezier(.4,0,.2,1), transform ${DISSOLVE_MS + 100}ms cubic-bezier(.4,0,.2,1)`;

    // Ready = DOM up and (on the homepage) the banner under the overlay has decoded.
    let imagesLeft = 0;
    if (window.location.pathname === '/') {
      (config.readyImages || []).forEach((src) => {
        imagesLeft += 1;
        const im = new Image();
        im.src = src;
        const done = () => { imagesLeft -= 1; };
        (im.decode ? im.decode() : Promise.resolve()).then(done, done);
      });
    }
    const isReady = () => document.readyState !== 'loading' && imagesLeft <= 0;

    const releasePage = () => {
      if (released) return;
      released = true;
      html.classList.remove('wp-preloading');
      html.classList.add('wp-revealing');
      window.dispatchEvent(new Event('wp:preloader-release'));
      later(() => html.classList.remove('wp-revealing'), 1700);
    };
    const remove = () => {
      if (removed) return;
      removed = true;
      html.style.overflow = prevOverflow;
      try { video?.pause(); } catch { /* ignore */ }
      releasePage();
      boot.remove();
      onDone();
    };

    let poll = 0;
    // The Skip chip goes the moment the dissolve (or a skip) begins.
    const hideSkip = () => {
      const b = skipBtn.current;
      if (b) { b.style.animation = 'none'; b.style.transition = 'opacity .15s ease'; b.style.opacity = '0'; b.style.pointerEvents = 'none'; }
    };
    const finish = () => {
      if (fin) return;
      fin = true;
      clearInterval(poll);
      hideSkip();
      releasePage();                       // the page's own animations start now
      boot.style.opacity = '0';
      boot.style.transform = 'scale(1.04)';
      boot.style.pointerEvents = 'none';
      later(remove, REMOVE_AFTER_MS);
    };
    let stillQueued = false;
    const go = () => {
      // Autoplay was refused (e.g. iOS Low Power Mode): index.html flags it - stop waiting for the video.
      if (video && !stillQueued && !mediaDone && video.dataset.state === 'blocked') { stillQueued = true; fallbackToStill(); }
      if (mediaDone && isReady()) finish();
    };
    poll = setInterval(go, 100);

    // ── video events ──
    // Freeze the video on its (bright) frame: it must not carry on darkening under the dissolve,
    // or while we wait for the page to be ready.
    // Some phones flash a black frame when a playing/paused <video> sits inside an element whose
    // opacity is animated. So the frame is also copied onto a canvas laid over the video: the
    // dissolve then fades a plain still picture, which cannot flash black.
    let frozen = false;
    const freezeFrame = () => {
      if (frozen || !video || !video.videoWidth || video.readyState < 2) return;
      frozen = true;
      try {
        const c = document.createElement('canvas');
        c.width = video.videoWidth;
        c.height = video.videoHeight;
        c.getContext('2d').drawImage(video, 0, 0, c.width, c.height);
        c.setAttribute('aria-hidden', 'true');
        c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block';
        video.after(c);
      } catch { /* the paused video frame stays as the fallback */ }
    };
    const markMediaDone = () => {
      freezeFrame();
      try { video?.pause(); } catch { /* ignore */ }
      mediaDone = true;
      go();
    };
    const onPlaying = () => { started = true; };
    const alphaMode = () => video?.dataset.mode === 'alpha';
    // Alpha mode: let the page's own animations start as the video begins to fade, hand the screen
    // back (clicks, scrolling) and hide Skip - the rest of the fade is the video's own.
    const alphaRelease = () => {
      hideSkip();
      boot.style.pointerEvents = 'none';
      html.style.overflow = prevOverflow;
      releasePage();
    };
    const onTime = () => {
      if (alphaMode()) {
        if (video.currentTime >= ALPHA_RELEASE_S && isReady()) alphaRelease();
        return;
      }
      if (video.duration && video.duration - video.currentTime <= DISSOLVE_BEFORE_END_S) markMediaDone();
    };
    // The video ended. Alpha mode: its last frames are fully transparent, so just remove the overlay.
    const onEnded = () => {
      if (alphaMode()) { fin = true; clearInterval(poll); alphaRelease(); remove(); return; }
      markMediaDone();
    };
    const fallbackToStill = () => { stillQueued = true; later(markMediaDone, Math.max(0, STILL_MS - (performance.now() - mountedAt))); };
    if (video) {
      video.addEventListener('playing', onPlaying);
      video.addEventListener('timeupdate', onTime);
      video.addEventListener('ended', onEnded);
      video.addEventListener('error', fallbackToStill);
      // Autoplay blocked (e.g. iOS Low Power Mode) or the connection is too slow to start:
      // keep the poster up for a moment and carry on - never wait on the video forever.
      later(() => { if (!started && !isPlaying() && !mediaDone && !stillQueued) { stillQueued = true; fallbackToStill(); } }, START_WATCHDOG_MS);
      if (video.ended) onEnded();
    } else {
      fallbackToStill();
    }
    later(markMediaDone, HARD_CAP_MS);
    later(finish, HARD_CAP_MS + 1500);

    // ── skip: Skip button, a tap, or a key - after the first moments ──
    const skip = () => {
      if (fin || performance.now() - mountedAt < SKIP_AFTER_MS) return;
      fin = true;
      clearInterval(poll);
      hideSkip();
      releasePage();
      boot.style.transition = `opacity ${SKIP_FADE_MS}ms ease`;
      boot.style.opacity = '0';
      boot.style.pointerEvents = 'none';
      later(remove, SKIP_FADE_MS + 40);
    };
    window.addEventListener('pointerdown', skip);
    window.addEventListener('keydown', skip);

    // Anything that unmounts us early must still give the page back.
    return () => {
      clearInterval(poll);
      timers.forEach(clearTimeout);
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('keydown', skip);
      if (video) {
        video.removeEventListener('playing', onPlaying);
        video.removeEventListener('timeupdate', onTime);
        video.removeEventListener('ended', onEnded);
        video.removeEventListener('error', fallbackToStill);
        try { video.pause(); } catch { /* ignore */ }
      }
      html.style.overflow = prevOverflow;
      html.classList.remove('wp-preloading', 'wp-revealing');
      if (!released) window.dispatchEvent(new Event('wp:preloader-release'));
      boot.remove();
    };
    // Mounted once per preload; the shell unmounts it through onDone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!portalTarget) return null;
  return createPortal(
    <button ref={skipBtn} type="button" className="wpv-skip" aria-label="Skip the intro video">Skip</button>,
    portalTarget,
  );
}
