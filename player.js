"use strict";
(() => {
    const status = document.getElementById("status");
    const q = new URLSearchParams(location.search);
    const type = q.get("type");
    let id = q.get("id") || "";
    const host = location.hostname;
    const valid = {channel: /^[a-zA-Z0-9_]{1,25}$/, video: /^v?[0-9]{1,20}$/, clip: /^[a-zA-Z0-9_-]{1,128}$/};
    if (location.protocol !== "https:" || !host.includes(".") || !Object.hasOwn(valid,type) || !valid[type].test(id)) {
        status.textContent = "Для официального плеера Twitch нужен HTTPS и корректная ссылка.";
        return;
    }
    if (innerWidth < 400 || innerHeight < 300) {
        status.textContent = "Открой плеер в окне не меньше 400 × 300.";
        return;
    }
    if (type === "video" && id.charAt(0) !== "v") id = "v" + id;
    const base = type === "clip" ? "https://clips.twitch.tv/embed" : "https://player.twitch.tv/";
    const url = new URL(base);
    url.searchParams.set(type, id);
    url.searchParams.set("parent", host);
    url.searchParams.set("autoplay", "false");
    url.searchParams.set("muted", "false");
    const frame = document.createElement("iframe");
    frame.title = "Официальный видеоплеер Twitch";
    frame.allow = "autoplay; fullscreen; picture-in-picture; encrypted-media";
    frame.allowFullscreen = true;
    frame.tabIndex = 0;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.src = url.href;
    document.getElementById("player").append(frame);
})();

