"use strict";
(() => {
    const status = document.getElementById("status");
    const q = new URLSearchParams(location.search);
    const type = q.get("type");
    let id = q.get("id") || "";
    const host = location.hostname;
    const valid = {channel: /^[a-zA-Z0-9_]{1,25}$/, video: /^v?[0-9]{1,20}$/, clip: /^[a-zA-Z0-9_-]{1,128}$/};
    const modes = new Set(["source", "auto", "1080", "720", "480", "360"]);
    const mode = modes.has(q.get("q")) ? q.get("q") : "source";
    if (location.protocol !== "https:" || !host.includes(".") || !Object.hasOwn(valid,type) || !valid[type].test(id)) {
        status.textContent = "Для официального плеера Twitch нужен HTTPS и корректная ссылка.";
        return;
    }
    if (innerWidth < 400 || innerHeight < 300) {
        status.textContent = "Открой плеер в окне не меньше 400 × 300.";
        return;
    }
    if (type === "video" && id.charAt(0) !== "v") id = "v" + id;
    const area = document.getElementById("player");
    const safeText = raw => typeof raw === "string" && /^[a-zA-Z0-9_.-]{1,48}$/.test(raw) ? raw : null;
    const list = raw => Array.isArray(raw) ? raw.slice(0, 40).map(x => {
        if(typeof x === "string") return {id:safeText(x), name:x};
        if(!x || typeof x !== "object") return null;
        return {id:safeText(x.group || x.id || x.quality), name:typeof x.name === "string" ? x.name.slice(0,60) : ""};
    }).filter(x => x && x.id) : [];
    function fit(row) {
        const val=(row.id+" "+row.name).match(/(\d{3,4})p(\d{2})?/i);
        return val ? {height:Number(val[1]), fps:Number(val[2]||0)} : {height:0,fps:0};
    }
    function select(rows) {
        const auto=rows.find(x=>x.id==="auto");
        if(mode==="auto") return auto;
        if(mode==="source"){
            const original=rows.find(x=>x.id==="chunked"||x.id==="source");
            if(original) return original;
        }
        const variants=rows.map(r=>({...r,...fit(r)})).filter(r=>r.height>0)
            .sort((a,b)=>b.height-a.height||b.fps-a.fps);
        if(mode==="source") return variants[0];
        return variants.find(r=>r.height<=Number(mode));
    }
    function basic() {
        const base=type==="clip"?"https://clips.twitch.tv/embed":"https://player.twitch.tv/";
        const url=new URL(base);
        url.searchParams.set(type,id);
        url.searchParams.set("parent",host);
        url.searchParams.set("autoplay","false");
        url.searchParams.set("muted","false");
        const frame=document.createElement("iframe");
        frame.title="Официальный видеоплеер Twitch";
        frame.allow="autoplay; fullscreen; picture-in-picture; encrypted-media";
        frame.allowFullscreen=true;
        frame.tabIndex=0;
        frame.referrerPolicy="strict-origin-when-cross-origin";
        frame.src=url.href;
        area.replaceChildren(frame);
        console.info("TVPLAYER mode="+(type==="clip"?"clip":"simple-fallback"));
    }
    if(type==="clip"){basic();return;}
    let initialized=false;
    const fallback=()=>{if(!initialized){initialized=true;basic();}};
    const sdk=document.createElement("script");
    sdk.src="https://player.twitch.tv/js/embed/v1.js";
    sdk.async=true;
    sdk.onerror=fallback;
    const expiry=setTimeout(fallback,9000);
    sdk.onload=()=>{
        if(initialized)return;
        clearTimeout(expiry);
        if(!window.Twitch || typeof window.Twitch.Player!=="function"){fallback();return;}
        try{
            const ctor=window.Twitch.Player;
            const player=new ctor("player",{width:"100%",height:"100%",[type]:id,parent:[host],autoplay:false,muted:false});
            let applied=false, retried=false;
            const apply=()=>{
                if(applied)return;
                try{
                    const selected=select(list(player.getQualities()));
                    if(!selected)return;
                    player.setQuality(selected.id);
                    applied=true;
                    console.info("TVPLAYER requested="+mode+" selected="+selected.id);
                }catch(_ignored){}
            };
            const report=()=>{
                try{
                    const q=safeText(player.getQuality())||"unknown";
                    const stats=player.getPlaybackStats();
                    const resolution=stats&&/^[0-9]{2,5}x[0-9]{2,5}$/.test(stats.videoResolution) ? stats.videoResolution : "unknown";
                    console.info("TVPLAYER playing quality="+q+" resolution="+resolution);
                }catch(_ignored){}
            };
            player.addEventListener(ctor.READY,apply);
            player.addEventListener(ctor.PLAYING,()=>{
                apply();
                if(!retried){
                    retried=true;
                    setTimeout(apply,900);setTimeout(apply,2600);setTimeout(report,4500);
                }
            });
            initialized=true;
        }catch(_ignored){fallback();}
    };
    document.head.append(sdk);
})();
