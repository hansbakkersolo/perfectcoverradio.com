// Plays the same day playlist as arfm.perfectcoverradio.com, at the same point in the broadcast.
import { parseM3u } from './player-runtime/m3u-parser.mjs';
import { createSchedule } from './player-runtime/schedule.mjs';

const STATION = 'https://arfm.perfectcoverradio.com/';
const MAX_LAG = 3; // seconds behind the broadcast before the player skips ahead
const byId = (id) => document.getElementById(id);
const audio = byId('audio');
const toggle = byId('toggle');
let getPosition;
let current;
let playing = false;

for (const button of document.querySelectorAll('[data-panel]')) {
  button.addEventListener('click', () => byId(button.dataset.panel).showModal());
}
for (const panel of document.querySelectorAll('dialog')) {
  // A click on the backdrop reports the dialog itself, outside its box.
  panel.addEventListener('click', (event) => {
    const box = panel.getBoundingClientRect();
    const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
    if (event.target === panel && !inside) panel.close();
  });
}
byId('volume').addEventListener('input', (event) => { audio.volume = Number(event.target.value); });

async function load(path) {
  const response = await fetch(new URL(path, STATION), { cache: 'no-cache' });
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response;
}

async function loadSchedule() {
  const [playlist, catalogue] = await Promise.all([
    load('playlist.m3u').then((response) => response.arrayBuffer()),
    load('trial-catalogue.json').then((response) => response.json()),
  ]);
  const inactive = new Set(catalogue.snapshot.poolEntries.filter(({ status }) => status !== 'active').map(({ id }) => id));
  const records = new Map(catalogue.slots.map((slot) => [slot.path, slot]));
  return createSchedule(parseM3u(playlist).map(({ pathname, title }) => {
    const record = records.get(pathname);
    if (!record) throw new Error(`Not in the catalogue: ${pathname}`);
    return { title, duration: record.duration, url: new URL(pathname, STATION).href, revoked: inactive.has(record.poolEntryId) };
  }));
}

function stop(message = '') {
  playing = false;
  current = undefined;
  audio.pause();
  toggle.setAttribute('aria-pressed', 'false');
  toggle.setAttribute('aria-label', 'Play');
  byId('message').textContent = message;
  update();
}

function play(track, offset) {
  current = track;
  if (track.revoked) {
    audio.pause();
    return;
  }
  audio.src = track.url;
  // A new track starts at its beginning unless the player has fallen behind.
  audio.currentTime = offset < MAX_LAG ? 0 : offset;
  audio.play().catch((error) => {
    if (playing && current === track && error.name !== 'AbortError') stop('This track could not be played. Please try again.');
  });
  if ('mediaSession' in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({ title: track.title, artist: 'A!R!FM Purrrfect Cover Radio' });
  }
}

const clockText = new Intl.DateTimeFormat('nl-NL', { timeZone: 'Europe/Amsterdam', day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const minutes = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

function update() {
  const now = new Date();
  byId('clock').textContent = `${clockText.format(now).replace(',', '')} NL`;
  if (!getPosition) return;
  const { track, offset } = getPosition(now);
  if (playing && track !== current && (!current || current.revoked || audio.ended || audio.paused || offset > MAX_LAG)) play(track, offset);
  const shown = playing && current ? current : track;
  const at = playing && !shown.revoked ? audio.currentTime : offset;
  byId('title').textContent = shown.title;
  byId('info-track').textContent = shown.title;
  byId('elapsed').textContent = minutes(Math.min(at, shown.duration));
  byId('duration').textContent = minutes(shown.duration);
  byId('progress').max = shown.duration;
  byId('progress').value = Math.min(at, shown.duration);
  byId('eq').classList.toggle('is-still', !playing || audio.paused);
}

toggle.addEventListener('click', () => {
  if (playing) {
    stop();
    return;
  }
  playing = true;
  toggle.setAttribute('aria-pressed', 'true');
  toggle.setAttribute('aria-label', 'Pause');
  byId('message').textContent = '';
  update();
});
audio.addEventListener('ended', update);
// Paused from outside the page, for example with a headset or media key.
audio.addEventListener('pause', () => {
  if (playing && audio.paused && !audio.ended && !current?.revoked) stop();
});

setInterval(update, 250);
update();
try {
  getPosition = await loadSchedule();
  toggle.disabled = false;
  update();
} catch (error) {
  console.error(error);
  byId('title').textContent = 'The station could not be loaded';
  byId('message').textContent = 'Please refresh the page to try again.';
}
