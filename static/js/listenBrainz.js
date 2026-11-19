/**
 * listenBrainz.js — "Meanwhile" now-playing sentence (ListenBrainz).
 *
 * Root: #now-playing. Asks ListenBrainz for the track playing now, else the most
 * recent listen (never cached; it changes too often), renders one sentence and
 * polls every 30 s. Public read API, no key. Playlists are rendered by Hugo, not here.
 * Moved off Last.fm 2026-11: Last.fm API keys need a paid Pro plan from 2026-12-01.
 */

const element = document.getElementById("now-playing");
if (element) {
  const USER = window.CONFIG?.listenbrainzUser || "fibrili";
  const BASE = `https://api.listenbrainz.org/1/user/${encodeURIComponent(USER)}`;
  const PROFILE = `https://listenbrainz.org/user/${encodeURIComponent(USER)}/`;
  const POLL_INTERVAL = 30000;

  function whenText(listen, nowPlaying) {
    if (nowPlaying) return ", now";
    const uts = Number(listen.listened_at);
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

  // MusicBrainz recording page when ListenBrainz matched the play, else the profile.
  function trackUrl(meta) {
    const mbid = meta.mbid_mapping?.recording_mbid || meta.additional_info?.recording_mbid;
    return mbid ? `https://musicbrainz.org/recording/${encodeURIComponent(mbid)}` : PROFILE;
  }

  function render(listen, nowPlaying) {
    const meta = listen?.track_metadata;
    if (!meta?.track_name) {
      if (element.dataset.fallback) element.textContent = element.dataset.fallback;
      return;
    }

    const link = document.createElement("a");
    link.href = trackUrl(meta);
    link.target = "_blank";
    link.rel = "noreferrer noopener";
    link.textContent = meta.track_name;

    const when = document.createElement("span");
    when.className = "np-when";
    when.textContent = whenText(listen, nowPlaying);

    element.replaceChildren("Listening to ", link);
    if (meta.artist_name) element.append(` by ${meta.artist_name}`);
    element.append(when);
    element.dataset.state = nowPlaying ? "playing" : "recent";
  }

  async function first(path) {
    const response = await fetch(`${BASE}/${path}`);
    if (!response.ok) throw new Error(`ListenBrainz ${response.status}`);
    return (await response.json())?.payload?.listens?.[0];
  }

  async function update() {
    try {
      const playing = await first("playing-now");
      if (playing) return render(playing, true);
      render(await first("listens?count=1"), false);
    } catch (err) {
      console.debug("listenBrainz: request failed", err);
    }
  }

  update();
  setInterval(update, POLL_INTERVAL);
}
