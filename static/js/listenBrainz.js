/**
 * listenBrainz.js — "Lately" now-playing sentence.
 *
 * Root: #now-playing. Renders one sentence and polls every 30 s (never cached; it
 * changes too often):
 *   playing now  -> "Listening to <track> by <artist>, now"
 *   otherwise    -> "Last listened to <track> by <artist>, 6 hours ago"
 * Sources, in order (both public read APIs, no key):
 *   1. ListenBrainz: playing-now, then listens?count=1
 *   2. Koito (music.htunteza.com, same plays via multi-scrobbler): used when
 *      ListenBrainz fails — its API sometimes answers without a CORS header.
 * If both fail, the server-rendered fallback text stays. Playlists are rendered by Hugo.
 * Moved off Last.fm 2026-11: Last.fm API keys need a paid Pro plan from 2026-12-01.
 */

const element = document.getElementById("now-playing");
if (element) {
  const USER = window.CONFIG?.listenbrainzUser || "fibrili";
  const LB = `https://api.listenbrainz.org/1/user/${encodeURIComponent(USER)}`;
  const KOITO = window.CONFIG?.koitoUrl || "https://music.htunteza.com";
  const POLL_INTERVAL = 30000;

  function whenText(uts, nowPlaying) {
    if (nowPlaying) return ", now";
    if (!Number.isFinite(uts)) return "";
    const diffMin = Math.max(0, Math.round((Date.now() / 1000 - uts) / 60));
    if (diffMin < 1) return ", just now";
    if (diffMin < 60) return `, ${diffMin} ${diffMin === 1 ? "minute" : "minutes"} ago`;
    const diffH = Math.round(diffMin / 60);
    if (diffH < 24) return `, ${diffH} ${diffH === 1 ? "hour" : "hours"} ago`;
    const played = new Date(uts * 1000);
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const dayDiff = Math.floor((startOfToday - played) / 86400000) + 1;
    if (dayDiff <= 1) return ", yesterday";
    if (dayDiff < 7) return `, ${dayDiff} days ago`;
    return `, on ${played.toLocaleDateString("en", { day: "numeric", month: "long" })}`;
  }

  async function getJSON(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url} ${response.status}`);
    return response.json();
  }

  // Each source returns {track, artist, url, uts, nowPlaying} or null (no plays at all).
  function fromListenBrainz(listen, nowPlaying) {
    const meta = listen?.track_metadata;
    if (!meta?.track_name) return null;
    const mbid = meta.mbid_mapping?.recording_mbid || meta.additional_info?.recording_mbid;
    return {
      track: meta.track_name,
      artist: meta.artist_name || "",
      url: mbid ? `https://musicbrainz.org/recording/${encodeURIComponent(mbid)}` : KOITO,
      uts: Number(listen.listened_at),
      nowPlaying,
    };
  }

  async function listenBrainz() {
    const playing = (await getJSON(`${LB}/playing-now`))?.payload?.listens?.[0];
    if (playing) return fromListenBrainz(playing, true);
    return fromListenBrainz((await getJSON(`${LB}/listens?count=1`))?.payload?.listens?.[0], false);
  }

  function fromKoito(track, time, nowPlaying) {
    if (!track?.title) return null;
    return {
      track: track.title,
      artist: (track.artists || []).map((a) => a.name).join(", "),
      url: track.id ? `${KOITO}/track/${track.id}` : KOITO,
      uts: time ? Date.parse(time) / 1000 : NaN,
      nowPlaying,
    };
  }

  async function koito() {
    const now = await getJSON(`${KOITO}/apis/web/v1/now-playing`);
    if (now?.currently_playing) return fromKoito(now.track, null, true);
    const item = (await getJSON(`${KOITO}/apis/web/v1/listens?period=all_time&limit=1`))?.items?.[0];
    return fromKoito(item?.track, item?.time, false);
  }

  function render(play) {
    if (!play) {
      if (element.dataset.fallback) element.textContent = element.dataset.fallback;
      return;
    }
    const link = document.createElement("a");
    link.href = play.url;
    link.target = "_blank";
    link.rel = "noreferrer noopener";
    link.textContent = play.track;

    const when = document.createElement("span");
    when.className = "np-when";
    when.textContent = whenText(play.uts, play.nowPlaying);

    element.replaceChildren(play.nowPlaying ? "Listening to " : "Last listened to ", link);
    if (play.artist) element.append(` by ${play.artist}`);
    element.append(when);
    element.dataset.state = play.nowPlaying ? "playing" : "recent";
  }

  async function update() {
    for (const source of [listenBrainz, koito]) {
      try {
        return render(await source());
      } catch (err) {
        console.debug("now-playing: source failed", err);
      }
    }
  }

  update();
  setInterval(update, POLL_INTERVAL);
}
