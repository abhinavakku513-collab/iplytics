import { useState, useEffect, useRef, useCallback } from "react";
import stats from "./data/stats.json";
import model from "./data/model.json";
import { predictMatch } from "./predict";
import { teamColors, shortDate } from "./teams";
import AllPlayers from "./AllPlayers";
import { playerRows } from "./players";

const { meta: META, teams: TEAM_STATS, seasons: SEASON_STATS, h2h: H2H_DATA, venues: VENUES, facts: FACTS } = stats;
const YEARS = `${META.first_season}–${META.last_season}`;
const CHAMPIONS_HISTORY = SEASON_STATS.filter(s => s.champion).map(s => ({ year: s.season, team: s.champion }));
const ACTIVE_TEAMS = Object.values(TEAM_STATS).filter(t => t.active).map(t => t.name);
const GROUNDS = VENUES.filter(v => v.last_season >= META.last_season - 2);
const BATTING_DATA = playerRows("all", "batting");
const BOWLING_DATA = playerRows("all", "bowling");

// 
// UTILS
// 
function useCountUp(target, duration = 2000, start = false) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!start) return;
    let startTime = null;
    const animate = (ts) => {
      if (!startTime) startTime = ts;
      const prog = Math.min((ts - startTime) / duration, 1);
      const ease = 1 - Math.pow(1 - prog, 3);
      setCount(Math.floor(ease * target));
      if (prog < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [target, duration, start]);
  return count;
}

function useIntersection(threshold = 0.2) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setVisible(true); }, { threshold });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  return [ref, visible];
}

// 
// LOADING SCREEN
// 
function LoadingScreen({ onDone }) {
  const [phase, setPhase] = useState(0);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const t1 = setTimeout(() => setPhase(1), 400);
    const t2 = setTimeout(() => setPhase(2), 1200);
    const t3 = setTimeout(() => setPhase(3), 2000);
    const t4 = setTimeout(() => onDone(), 3000);
    let p = 0;
    const iv = setInterval(() => { p += 2; setProgress(Math.min(p, 100)); if (p >= 100) clearInterval(iv); }, 50);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); clearTimeout(t4); clearInterval(iv); };
  }, [onDone]);
  return (
    <div style={{ position:"fixed",inset:0,background:"#020408",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",zIndex:9999,fontFamily:"'Inter',sans-serif" }}>
      {/* Stadium lights */}
      {[0,1,2,3].map(i => (
        <div key={i} style={{ position:"absolute",top:0,left:`${15 + i*25}%`,width:2,height:"40%",background:`linear-gradient(180deg, rgba(255,200,50,0.8) 0%, transparent 100%)`,transform:`rotate(${-20+i*13}deg)`,transformOrigin:"top center",animation:`sweep${i%2?'R':'L'} 3s ease-in-out infinite`,opacity:0.6 }} />
      ))}
      {/* Cricket ball */}
      <div style={{ width:80,height:80,borderRadius:"50%",background:"radial-gradient(circle at 35% 35%, #ff4444, #aa1111)",boxShadow:"0 0 40px rgba(255,68,68,0.6), 0 0 80px rgba(255,68,68,0.3)",marginBottom:40,animation:"spinBall 1s linear infinite",position:"relative",display:"flex",alignItems:"center",justifyContent:"center" }}>
        <div style={{ position:"absolute",width:"100%",height:3,background:"rgba(255,255,255,0.3)",borderRadius:2 }} />
        <div style={{ position:"absolute",width:3,height:"100%",background:"rgba(255,255,255,0.3)",borderRadius:2 }} />
      </div>
      {/* Logo */}
      <div style={{ opacity: phase >= 1 ? 1 : 0, transform: phase >= 1 ? "translateY(0)" : "translateY(20px)", transition:"all 0.8s ease", textAlign:"center" }}>
        <div style={{ fontSize:42,fontWeight:800,letterSpacing:-1,background:"linear-gradient(135deg, #fff 0%, #60a5fa 50%, #a78bfa 100%)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",marginBottom:8 }}>IPLytics</div>
        <div style={{ color:"rgba(255,255,255,0.5)",fontSize:14,letterSpacing:4,textTransform:"uppercase" }}>Cricket Intelligence Platform</div>
      </div>
      {/* Progress */}
      <div style={{ marginTop:48,width:280,opacity: phase >= 2 ? 1 : 0,transition:"opacity 0.5s" }}>
        <div style={{ height:2,background:"rgba(255,255,255,0.1)",borderRadius:2,overflow:"hidden" }}>
          <div style={{ height:"100%",width:`${progress}%`,background:"linear-gradient(90deg, #3b82f6, #8b5cf6)",transition:"width 0.05s linear",borderRadius:2 }} />
        </div>
        <div style={{ display:"flex",justifyContent:"space-between",marginTop:12,fontSize:11,color:"rgba(255,255,255,0.4)" }}>
          <span>{phase >= 2 ? "Processing match data..." : ""}{phase >= 3 ? "Ready." : ""}</span>
          <span>{progress}%</span>
        </div>
      </div>
      <style>{`
        @keyframes spinBall { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        @keyframes sweepL { 0%,100%{transform:rotate(-30deg);opacity:0.6} 50%{transform:rotate(10deg);opacity:0.9} }
        @keyframes sweepR { 0%,100%{transform:rotate(30deg);opacity:0.6} 50%{transform:rotate(-10deg);opacity:0.9} }
      `}</style>
    </div>
  );
}

// 
// NAV
// 
function Nav({ page, setPage }) {
  const pages = ["Dashboard","Teams","Players","Predict"];
  return (
    <nav style={{ position:"fixed",top:0,left:0,right:0,zIndex:100,background:"rgba(2,4,8,0.92)",backdropFilter:"blur(20px)",borderBottom:"1px solid rgba(255,255,255,0.05)",height:64,display:"flex",alignItems:"center",padding:"0 24px",justifyContent:"space-between" }}>
      <div style={{ display:"flex",alignItems:"center",gap:10 }}>
        <div style={{ width:32,height:32,borderRadius:"50%",background:"radial-gradient(circle at 35% 35%, #ff4444, #aa1111)",boxShadow:"0 0 15px rgba(255,68,68,0.5)" }} />
        <span style={{ fontWeight:800,fontSize:18,background:"linear-gradient(135deg,#fff,#60a5fa)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent" }}>IPLytics</span>
      </div>
      <div style={{ display:"flex",gap:4 }}>
        {pages.map(p => (
          <button key={p} onClick={() => setPage(p)} style={{ padding:"8px 18px",borderRadius:8,border:"none",cursor:"pointer",fontWeight:600,fontSize:13,background: page===p ? "rgba(99,102,241,0.3)" : "transparent",color: page===p ? "#a5b4fc" : "rgba(255,255,255,0.55)",transition:"all 0.2s",position:"relative" }}>
            {p}
            {page===p && <div style={{ position:"absolute",bottom:4,left:"50%",transform:"translateX(-50%)",width:20,height:2,borderRadius:1,background:"#6366f1" }} />}
          </button>
        ))}
      </div>
    </nav>
  );
}

// 
// HERO SECTION
// 
function Hero({ setPage }) {
  const [mounted, setMounted] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [lettersDone, setLettersDone] = useState(false);
  const headline = "The Intelligence Behind Every Six";
  useEffect(() => {
    setTimeout(() => setMounted(true), 100);
    setTimeout(() => setLettersDone(true), headline.length * 60 + 500);
  }, []);
  const handleMouse = useCallback((e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePos({ x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height });
  }, []);

  const stats = [
    { label: "Matches Analyzed", value: META.matches, suffix: "" },
    { label: "Balls Bowled", value: META.deliveries, suffix: "" },
    { label: "Seasons Covered", value: META.seasons, suffix: "" },
    { label: "Players", value: META.players, suffix: "" },
  ];

  return (
    <div onMouseMove={handleMouse} style={{ minHeight:"100vh",background:"radial-gradient(ellipse at 50% 100%, #0a1020 0%, #020408 70%)",position:"relative",overflow:"hidden",display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",paddingTop:64 }}>
      {/* Mouse-follow glow */}
      <div style={{ position:"absolute",width:600,height:600,borderRadius:"50%",background:`radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%)`,left:`${mousePos.x * 100}%`,top:`${mousePos.y * 100}%`,transform:"translate(-50%,-50%)",pointerEvents:"none",transition:"left 0.3s ease, top 0.3s ease" }} />
      {/* Stadium arcs */}
      {[300,380,460,540].map((r,i) => (
        <div key={i} style={{ position:"absolute",width:r*2,height:r*2,borderRadius:"50%",border:`1px solid rgba(99,102,241,${0.04+i*0.02})`,bottom:-r,left:"50%",transform:"translateX(-50%)",animation:`pulse ${3+i*0.5}s ease-in-out infinite alternate` }} />
      ))}
      {/* Floodlights */}
      {[-35,-18,0,18,35].map((angle,i) => (
        <div key={i} style={{ position:"absolute",top:0,left:"50%",width:2,height:"55%",background:`linear-gradient(180deg, rgba(255,230,100,${0.3+i*0.05}) 0%, transparent 100%)`,transform:`translateX(-50%) rotate(${angle}deg)`,transformOrigin:"top center",animation:`floodlight ${4+i*0.7}s ease-in-out infinite alternate`,opacity:0.5 }} />
      ))}
      {/* Particles */}
      {Array.from({length:40}).map((_,i) => (
        <div key={i} style={{ position:"absolute",width:2,height:2,borderRadius:"50%",background:`hsl(${220+i*10},70%,${60+i%3*10}%)`,left:`${Math.random()*100}%`,top:`${Math.random()*100}%`,animation:`float ${3+Math.random()*4}s ease-in-out ${Math.random()*3}s infinite alternate`,opacity:0.4+Math.random()*0.4 }} />
      ))}
      {/* Content */}
      <div style={{ textAlign:"center",zIndex:2,padding:"0 24px",maxWidth:800 }}>
        <div style={{ opacity: mounted?1:0, transform: mounted?"translateY(0)":"translateY(30px)", transition:"all 1s ease 0.3s", fontSize:12,letterSpacing:5,color:"rgba(99,102,241,0.9)",textTransform:"uppercase",marginBottom:24,fontWeight:600 }}>
          IPL {YEARS}  ·  {META.matches.toLocaleString()} Matches  ·  Data up to {shortDate(META.last_match)}
        </div>
        <h1 style={{ fontSize:"clamp(32px,6vw,72px)",fontWeight:900,letterSpacing:-2,lineHeight:1.1,marginBottom:24,color:"transparent",margin:"0 0 24px" }}>
          {headline.split("").map((ch, i) => (
            <span key={i} style={{ display:"inline-block",opacity:mounted?1:0,transform:mounted?"translateY(0)":"translateY(20px)",transition:`all 0.4s ease ${i*0.06}s`,background:"linear-gradient(135deg, #fff 0%, #93c5fd 50%, #c4b5fd 100%)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",whiteSpace:ch===" "?"pre":"normal" }}>{ch}</span>
          ))}
        </h1>
        <p style={{ opacity: mounted?1:0, transform: mounted?"translateY(0)":"translateY(20px)", transition:"all 0.8s ease 1.5s", fontSize:18,color:"rgba(255,255,255,0.55)",maxWidth:520,margin:"24px auto 48px",lineHeight:1.7 }}>
          Every IPL match since {META.first_season}, ball by ball, with a tested prediction for any matchup.
        </p>
        <div style={{ display:"flex",gap:16,justifyContent:"center",flexWrap:"wrap",opacity: mounted?1:0, transform: mounted?"translateY(0)":"translateY(20px)", transition:"all 0.8s ease 2s" }}>
          <button onClick={() => setPage("Predict")} style={{ padding:"14px 32px",borderRadius:12,border:"none",cursor:"pointer",fontWeight:700,fontSize:15,background:"linear-gradient(135deg, #6366f1, #8b5cf6)",color:"#fff",boxShadow:"0 0 30px rgba(99,102,241,0.4)",transition:"all 0.2s" }}
            onMouseEnter={e => e.target.style.transform="scale(1.05)"} onMouseLeave={e => e.target.style.transform="scale(1)"}>
            Predict a Match →
          </button>
          <button onClick={() => setPage("Teams")} style={{ padding:"14px 32px",borderRadius:12,border:"1px solid rgba(255,255,255,0.15)",cursor:"pointer",fontWeight:600,fontSize:15,background:"rgba(255,255,255,0.05)",color:"rgba(255,255,255,0.85)",transition:"all 0.2s" }}
            onMouseEnter={e => e.target.style.background="rgba(255,255,255,0.1)"} onMouseLeave={e => e.target.style.background="rgba(255,255,255,0.05)"}>
            Explore Teams
          </button>
        </div>
      </div>
      {/* KPI Strip */}
      <div style={{ display:"flex",gap:0,marginTop:80,width:"100%",maxWidth:800,borderTop:"1px solid rgba(255,255,255,0.06)",paddingTop:32,justifyContent:"center",flexWrap:"wrap",zIndex:2 }}>
        {stats.map((s,i) => <StatCounter key={i} {...s} delay={2200+i*200} mounted={mounted} />)}
      </div>
      <style>{`
        @keyframes pulse { from{opacity:0.5;transform:translateX(-50%) scale(0.97)} to{opacity:1;transform:translateX(-50%) scale(1)} }
        @keyframes floodlight { from{opacity:0.3;transform:translateX(-50%) rotate(var(--a,0deg))} to{opacity:0.7} }
        @keyframes float { from{transform:translateY(0) scale(1)} to{transform:translateY(-20px) scale(1.2)} }
      `}</style>
    </div>
  );
}

function StatCounter({ label, value, suffix, delay, mounted }) {
  const [started, setStarted] = useState(false);
  const count = useCountUp(Math.floor(value), 2000, started);
  useEffect(() => { if (mounted) { const t = setTimeout(() => setStarted(true), delay); return () => clearTimeout(t); } }, [mounted, delay]);
  return (
    <div style={{ flex:"1 1 160px",textAlign:"center",padding:"0 24px" }}>
      <div style={{ fontSize:32,fontWeight:800,background:"linear-gradient(135deg,#fff,#93c5fd)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent" }}>
        {count.toLocaleString()}{suffix}
      </div>
      <div style={{ fontSize:11,color:"rgba(255,255,255,0.4)",marginTop:4,letterSpacing:1,textTransform:"uppercase" }}>{label}</div>
    </div>
  );
}

// 
// DASHBOARD PAGE
// 
function Dashboard({ setPage }) {
  const [ref, vis] = useIntersection(0.1);
  return (
    <div style={{ minHeight:"100vh",background:"#020408",paddingTop:80,color:"#fff",fontFamily:"'Inter',sans-serif" }}>
      <Hero setPage={setPage} />
      <div ref={ref} style={{ padding:"80px 24px",maxWidth:1200,margin:"0 auto" }}>
        {/* Season stats */}
        <SectionHeader title="Season Overview" sub={`IPL ${YEARS}, up to ${shortDate(META.last_match)}`} visible={vis} />
        <SeasonChart visible={vis} />
        <div style={{ height:60 }} />
        <SectionHeader title="All-Time Champions" sub={`Trophy winners across ${CHAMPIONS_HISTORY.length} seasons`} visible={vis} />
        <ChampionsGrid visible={vis} />
        <div style={{ height:60 }} />
        <SectionHeader title="Toss & Victory Analysis" sub="How the toss impacts match outcomes" visible={vis} />
        <TossAnalysis visible={vis} />
        <div style={{ height:60 }} />
        <DataIntelligence visible={vis} />
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// DATA INTELLIGENCE SECTION
// ═══════════════════════════════════════════════════════════
const INSIGHTS = [
  {
    id: 0,
    label: "Toss Advantage",
    stat: `${FACTS.toss_win_match_pct}%`,
    title: "What the Toss Is Worth",
    body: `The team that wins the toss goes on to win ${FACTS.toss_win_match_pct}% of decided matches. A coin flip would be 50%.`,
    accent: "#6366f1",
    accentDim: "rgba(99,102,241,0.12)",
    accentBorder: "rgba(99,102,241,0.25)",
    icon: "T",
  },
  {
    id: 1,
    label: "Death Overs",
    stat: `${FACTS.death_rate}`,
    title: "Death Overs Score Fastest",
    body: `Overs 16 to 20 go for ${FACTS.death_rate} runs an over, against ${FACTS.powerplay_rate} in the powerplay.`,
    accent: "#f59e0b",
    accentDim: "rgba(245,158,11,0.12)",
    accentBorder: "rgba(245,158,11,0.25)",
    icon: "D",
  },
  {
    id: 2,
    label: "Most Wins",
    stat: `${FACTS.most_wins[0].wins}W`,
    title: `Most Wins: ${FACTS.most_wins[0].team}`,
    body: `${FACTS.most_wins[0].team} have won ${FACTS.most_wins[0].wins} matches and ${FACTS.most_wins[0].titles} titles. ${FACTS.most_wins[1].team} are next with ${FACTS.most_wins[1].wins} wins and ${FACTS.most_wins[1].titles} titles.`,
    accent: "#004BA0",
    accentDim: "rgba(0,75,160,0.18)",
    accentBorder: "rgba(0,163,224,0.3)",
    icon: "M",
  },
  {
    id: 3,
    label: "Field First",
    stat: `${Math.round(FACTS.field_first_pct)}%`,
    title: "Captains and the Chase",
    body: `${FACTS.field_first_pct}% of toss winners have chosen to field first.`,
    accent: "#10b981",
    accentDim: "rgba(16,185,129,0.12)",
    accentBorder: "rgba(16,185,129,0.25)",
    icon: "C",
  },
  {
    id: 4,
    label: "Grounds",
    stat: `${FACTS.top_venues[0].matches}`,
    title: `Busiest Ground: ${FACTS.top_venues[0].name}`,
    body: `${FACTS.top_venues[0].name} has hosted ${FACTS.top_venues[0].matches} matches, ahead of ${FACTS.top_venues[1].name} (${FACTS.top_venues[1].matches}) and ${FACTS.top_venues[2].name} (${FACTS.top_venues[2].matches}).`,
    accent: "#8b5cf6",
    accentDim: "rgba(139,92,246,0.12)",
    accentBorder: "rgba(139,92,246,0.25)",
    icon: "V",
  },
  {
    id: 5,
    label: "Top Scorer",
    stat: FACTS.top_scorer.runs.toLocaleString(),
    title: `Top Scorer: ${FACTS.top_scorer.name}`,
    body: `${FACTS.top_scorer.name} leads the all-time list with ${FACTS.top_scorer.runs.toLocaleString()} runs in ${FACTS.top_scorer.matches} matches.`,
    accent: "#ef4444",
    accentDim: "rgba(239,68,68,0.12)",
    accentBorder: "rgba(239,68,68,0.25)",
    icon: "K",
  },
];

function DataIntelligence({ visible }) {
  const [active, setActive] = useState(null);
  const [hovIdx, setHovIdx] = useState(null);

  return (
    <div>
      {/* Section heading */}
      <div style={{ marginBottom:40, opacity:visible?1:0, transform:visible?"translateY(0)":"translateY(30px)", transition:"all 0.7s ease" }}>
        <div style={{ fontSize:11,letterSpacing:4,color:"rgba(99,102,241,0.9)",textTransform:"uppercase",fontWeight:600,marginBottom:8 }}>
          Patterns the Numbers Reveal
        </div>
        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-end",flexWrap:"wrap",gap:12 }}>
          <h2 style={{ fontSize:28,fontWeight:800,color:"#fff",margin:0,letterSpacing:-0.5 }}>Data Intelligence</h2>
          <div style={{ fontSize:12,color:"rgba(255,255,255,0.3)" }}>From {META.deliveries.toLocaleString()} balls and {META.matches.toLocaleString()} matches</div>
        </div>
      </div>

      {/* Cards grid */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))", gap:16 }}>
        {INSIGHTS.map((ins, i) => {
          const isHov = hovIdx === i;
          const isActive = active === i;
          return (
            <div
              key={ins.id}
              onClick={() => setActive(isActive ? null : i)}
              onMouseEnter={() => setHovIdx(i)}
              onMouseLeave={() => setHovIdx(null)}
              style={{
                background: isActive ? ins.accentDim : isHov ? "rgba(255,255,255,0.04)" : "rgba(255,255,255,0.02)",
                border: `1px solid ${isActive ? ins.accentBorder : isHov ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.06)"}`,
                borderRadius: 16,
                padding: "24px",
                cursor: "pointer",
                opacity: visible ? 1 : 0,
                transform: visible
                  ? isHov ? "translateY(-4px)" : "translateY(0)"
                  : "translateY(40px)",
                transition: `opacity 0.5s ease ${i * 0.08}s, transform 0.2s ease, border-color 0.2s, box-shadow 0.2s, background 0.2s`,
                boxShadow: isHov ? `0 12px 32px ${ins.accent}22` : "none",
                position: "relative",
                overflow: "hidden",
              }}
            >
              {/* Subtle top glow bar */}
              <div style={{ position:"absolute",top:0,left:0,right:0,height:2,background:`linear-gradient(90deg,transparent,${ins.accent},transparent)`,opacity: isActive || isHov ? 1 : 0,transition:"opacity 0.3s" }} />

              {/* Top row: icon badge + stat */}
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:18 }}>
                <div style={{ width:38, height:38, borderRadius:10, background: ins.accentDim, border:`1px solid ${ins.accentBorder}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:14, fontWeight:900, color: ins.accent, letterSpacing:-0.5, flexShrink:0 }}>
                  {ins.icon}
                </div>
                <StatBadge value={ins.stat} accent={ins.accent} visible={visible} delay={i * 80} active={isActive || isHov} />
              </div>

              {/* Title */}
              <div style={{ fontSize:14, fontWeight:800, color:"#fff", marginBottom:10, lineHeight:1.4, letterSpacing:-0.2 }}>
                {ins.title}
              </div>

              {/* Body — always visible, opacity shifts */}
              <div style={{ fontSize:12, color:"rgba(255,255,255,0.5)", lineHeight:1.7, transition:"color 0.2s", ...(isHov || isActive ? { color:"rgba(255,255,255,0.7)" } : {}) }}>
                {ins.body}
              </div>

              {/* Category tag */}
              <div style={{ marginTop:14, display:"inline-block", fontSize:10, fontWeight:700, letterSpacing:1.5, textTransform:"uppercase", color:ins.accent, padding:"3px 8px", background:ins.accentDim, borderRadius:4, border:`1px solid ${ins.accentBorder}` }}>
                {ins.label}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StatBadge({ value, accent, visible, delay, active }) {
  return (
    <div style={{ textAlign:"right" }}>
      <div style={{ fontSize:22, fontWeight:900, color: active ? accent : "rgba(255,255,255,0.85)", letterSpacing:-0.5, transition:"color 0.2s", fontVariantNumeric:"tabular-nums" }}>
        {value}
      </div>
    </div>
  );
}

function SectionHeader({ title, sub, visible }) {
  return (
    <div style={{ marginBottom:32,opacity:visible?1:0,transform:visible?"translateY(0)":"translateY(30px)",transition:"all 0.7s ease" }}>
      <div style={{ fontSize:11,letterSpacing:4,color:"rgba(99,102,241,0.9)",textTransform:"uppercase",fontWeight:600,marginBottom:8 }}>{sub}</div>
      <h2 style={{ fontSize:28,fontWeight:800,color:"#fff",margin:0,letterSpacing:-0.5 }}>{title}</h2>
    </div>
  );
}

function SeasonChart({ visible }) {
  const [hov, setHov] = useState(null);
  const maxR = Math.max(...SEASON_STATS.map(s => s.runs));
  return (
    <div style={{ background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:16,padding:24,overflow:"hidden" }}>
      <div style={{ display:"flex",gap:4,alignItems:"flex-end",height:180,paddingBottom:8 }}>
        {SEASON_STATS.map((s,i) => {
          const h = (s.runs / maxR) * 160;
          return (
            <div key={s.season} onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)}
              style={{ flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:4,cursor:"pointer" }}>
              <div style={{ width:"100%",background: hov===i ? "linear-gradient(180deg,#6366f1,#8b5cf6)" : "linear-gradient(180deg,rgba(99,102,241,0.6),rgba(139,92,246,0.3))",borderRadius:"4px 4px 0 0",height: visible ? h : 0,transition:`height ${0.5+i*0.05}s cubic-bezier(0.34,1.56,0.64,1) ${i*0.05}s`,minHeight:4,position:"relative" }}>
                {hov===i && <div style={{ position:"absolute",bottom:"105%",left:"50%",transform:"translateX(-50%)",background:"rgba(0,0,0,0.9)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:8,padding:"8px 12px",fontSize:11,whiteSpace:"nowrap",zIndex:10,lineHeight:1.6 }}>
                  <div style={{ fontWeight:700,color:"#a5b4fc" }}>{s.season}</div>
                  <div>Runs: {s.runs.toLocaleString()}</div>
                  <div>Sixes: {s.sixes}</div>
                  <div> {s.champion ? s.champion.split(' ').slice(-1) : 'In progress'}</div>
                </div>}
              </div>
              <div style={{ fontSize:10,color:"rgba(255,255,255,0.4)",transform:"rotate(-45deg)",transformOrigin:"center",marginTop:4 }}>{s.season}</div>
            </div>
          );
        })}
      </div>
      <div style={{ display:"flex",gap:24,marginTop:16,borderTop:"1px solid rgba(255,255,255,0.06)",paddingTop:16,flexWrap:"wrap" }}>
        {[["Total Runs", SEASON_STATS.reduce((a,s)=>a+s.runs,0).toLocaleString()], ["Total Sixes", SEASON_STATS.reduce((a,s)=>a+s.sixes,0).toLocaleString()], ["Total Wickets", SEASON_STATS.reduce((a,s)=>a+s.wickets,0).toLocaleString()], ["Avg Runs/Match", Math.round(SEASON_STATS.reduce((a,s)=>a+s.runs,0)/META.matches)]].map(([l,v]) => (
          <div key={l} style={{ flex:"1 1 120px" }}>
            <div style={{ fontSize:20,fontWeight:800,color:"#a5b4fc" }}>{v}</div>
            <div style={{ fontSize:11,color:"rgba(255,255,255,0.4)",marginTop:2 }}>{l}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ChampionsGrid({ visible }) {
  return (
    <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(160px,1fr))",gap:12 }}>
      {CHAMPIONS_HISTORY.map((c,i) => {
        const colors = teamColors(c.team);
        return (
          <div key={c.year} style={{ background:`linear-gradient(135deg, ${colors.primary}22, ${colors.primary}11)`,border:`1px solid ${colors.primary}44`,borderRadius:12,padding:"16px 12px",textAlign:"center",opacity:visible?1:0,transform:visible?"translateY(0)":"translateY(30px)",transition:`all 0.5s ease ${i*0.05}s`,cursor:"default" }}
            onMouseEnter={e => { e.currentTarget.style.transform="translateY(-4px)"; e.currentTarget.style.boxShadow=`0 12px 30px ${colors.primary}44`; }}
            onMouseLeave={e => { e.currentTarget.style.transform="translateY(0)"; e.currentTarget.style.boxShadow="none"; }}>
            <div style={{ fontSize:22,marginBottom:6,color:colors.accent,fontWeight:900,letterSpacing:-1 }}>#{i+1}</div>
            <div style={{ fontSize:20,fontWeight:800,color:"#fff" }}>{c.year}</div>
            <div style={{ fontSize:11,color:colors.accent,marginTop:4,fontWeight:600,lineHeight:1.3 }}>{c.team.split(' ').slice(-2).join(' ')}</div>
          </div>
        );
      })}
    </div>
  );
}

function TossAnalysis({ visible }) {
  const teams = Object.values(TEAM_STATS).filter(t => t.active).sort((a,b) => b.toss_match_win_rate - a.toss_match_win_rate);
  return (
    <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:16 }}>
      <div style={{ background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:16,padding:24,opacity:visible?1:0,transition:"all 0.7s ease" }}>
        <div style={{ fontSize:13,color:"rgba(255,255,255,0.5)",marginBottom:16 }}>Matches Won After Winning the Toss</div>
        {teams.map((t,i) => {
          const colors = teamColors(t.name);
          return (
            <div key={t.name} style={{ marginBottom:12 }}>
              <div style={{ display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:4 }}>
                <span style={{ color:"rgba(255,255,255,0.7)" }}>{t.name.split(' ').slice(-2).join(' ')}</span>
                <span style={{ color:colors.accent,fontWeight:700 }}>{t.toss_match_win_rate}%</span>
              </div>
              <div style={{ height:6,background:"rgba(255,255,255,0.06)",borderRadius:3,overflow:"hidden" }}>
                <div style={{ height:"100%",width: visible ? `${t.toss_match_win_rate}%` : "0%",background:`linear-gradient(90deg, ${colors.primary||"#6366f1"}, ${colors.accent||"#8b5cf6"})`,borderRadius:3,transition:`width ${0.8+i*0.1}s ease ${i*0.05}s` }} />
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:16,padding:24,opacity:visible?1:0,transition:"all 0.7s ease 0.2s" }}>
        <div style={{ fontSize:13,color:"rgba(255,255,255,0.5)",marginBottom:20 }}>Bat First vs Field First Wins</div>
        {teams.map((t,i) => {
          const total = t.bat_first_wins + t.field_first_wins;
          const batPct = total > 0 ? (t.bat_first_wins / total * 100) : 50;
          const colors = teamColors(t.name);
          return (
            <div key={t.name} style={{ marginBottom:10 }}>
              <div style={{ fontSize:11,color:"rgba(255,255,255,0.5)",marginBottom:3 }}>{t.name.split(' ').slice(-2).join(' ')}</div>
              <div style={{ display:"flex",height:8,borderRadius:4,overflow:"hidden",gap:1 }}>
                <div style={{ flex:batPct,background:colors.primary||"#3b82f6",transition:`flex ${0.8}s ease ${i*0.05}s` }} />
                <div style={{ flex:100-batPct,background:"rgba(255,255,255,0.1)" }} />
              </div>
              <div style={{ display:"flex",justifyContent:"space-between",fontSize:10,color:"rgba(255,255,255,0.3)",marginTop:2 }}>
                <span>Bat: {t.bat_first_wins}W</span><span>Field: {t.field_first_wins}W</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// 
// TEAMS PAGE
// 
function TeamsPage() {
  const [selected, setSelected] = useState(null);
  const [h2hT1, setH2hT1] = useState("Mumbai Indians");
  const [h2hT2, setH2hT2] = useState("Chennai Super Kings");
  const [ref, vis] = useIntersection(0.05);
  const teams = Object.values(TEAM_STATS);
  const activeTeams = teams;

  return (
    <div ref={ref} style={{ minHeight:"100vh",background:"#020408",paddingTop:100,color:"#fff",fontFamily:"'Inter',sans-serif" }}>
      <div style={{ padding:"0 24px",maxWidth:1200,margin:"0 auto" }}>
        <SectionHeader title="IPL Teams" sub="All-time performance analytics" visible={vis} />
        <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))",gap:16,marginBottom:60 }}>
          {activeTeams.map((t,i) => <TeamCard key={t.name} team={t} i={i} vis={vis} selected={selected===t.name} onClick={() => setSelected(selected===t.name ? null : t.name)} />)}
        </div>
        {selected && <TeamDetail team={TEAM_STATS[selected]} />}
        {/* H2H Section */}
        <div style={{ marginTop:60 }}>
          <SectionHeader title="Head-to-Head" sub="Direct matchup records" visible={vis} />
          <H2HAnalysis t1={h2hT1} t2={h2hT2} setT1={setH2hT1} setT2={setH2hT2} teams={activeTeams.map(t=>t.name)} />
        </div>
      </div>
    </div>
  );
}

function TeamCard({ team, i, vis, selected, onClick }) {
  const [hov, setHov] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const colors = teamColors(team.name);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 15;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * -15;
    setTilt({ x, y });
  };

  return (
    <div onClick={onClick} onMouseEnter={() => setHov(true)} onMouseLeave={() => { setHov(false); setTilt({x:0,y:0}); }}
      onMouseMove={handleMouseMove}
      style={{ background: selected ? `linear-gradient(135deg, ${colors.primary}33, ${colors.secondary}22)` : `linear-gradient(135deg, ${colors.primary}18, rgba(255,255,255,0.02))`,
        border:`1px solid ${selected ? colors.accent+"66" : colors.primary+"33"}`,borderRadius:16,padding:24,cursor:"pointer",
        opacity:vis?1:0,transform:vis ? (hov ? `perspective(600px) rotateX(${tilt.y}deg) rotateY(${tilt.x}deg) translateY(-4px)` : "translateY(0)") : "translateY(40px)",
        transition:`opacity 0.5s ease ${i*0.07}s, transform 0.15s ease, border-color 0.2s, box-shadow 0.2s`,
        boxShadow: hov ? `0 16px 40px ${colors.primary}44, 0 0 60px ${colors.primary}22` : "none",
        position:"relative",overflow:"hidden" }}>
      {/* Shine sweep */}
      {hov && <div style={{ position:"absolute",top:0,left:"-100%",width:"60%",height:"100%",background:"linear-gradient(90deg,transparent,rgba(255,255,255,0.05),transparent)",animation:"shine 0.8s ease forwards",pointerEvents:"none" }} />}
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:16 }}>
        <div>
          <div style={{ width:36,height:36,borderRadius:8,background:`linear-gradient(135deg,${colors.primary},${colors.secondary})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,fontWeight:900,color:"#fff",letterSpacing:-0.5,flexShrink:0 }}>{team.name.split(' ').map(w=>w[0]).slice(0,2).join('')}</div>
          <div style={{ fontWeight:800,fontSize:15,color:"#fff",marginTop:6,lineHeight:1.3 }}>{team.name}</div>
          <div style={{ fontSize:10,color:"rgba(255,255,255,0.45)",marginTop:3 }}>{[team.titles.length ? `Champions ${team.titles.join(", ")}` : "", team.active ? "" : "No longer playing"].filter(Boolean).join(" · ")}</div>
        </div>
        <div style={{ textAlign:"right" }}>
          <div style={{ fontSize:28,fontWeight:900,color:colors.accent }}>{team.win_percentage}%</div>
          <div style={{ fontSize:10,color:"rgba(255,255,255,0.4)" }}>Win Rate</div>
        </div>
      </div>
      <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8 }}>
        {[["Matches",team.total_matches],["Wins",team.wins],["Toss%",team.toss_win_rate+"%"]].map(([l,v]) => (
          <div key={l} style={{ background:"rgba(0,0,0,0.2)",borderRadius:8,padding:"8px 6px",textAlign:"center" }}>
            <div style={{ fontSize:15,fontWeight:700,color:hov?colors.accent:"rgba(255,255,255,0.9)" }}>{v}</div>
            <div style={{ fontSize:9,color:"rgba(255,255,255,0.35)",marginTop:2 }}>{l}</div>
          </div>
        ))}
      </div>
      <style>{`@keyframes shine{to{left:150%}}`}</style>
    </div>
  );
}

function TeamDetail({ team }) {
  const colors = teamColors(team.name);
  const seasonData = Object.entries(team.season_wins).map(([y,w]) => ({ year:y, wins:w }));
  const maxW = Math.max(1, ...seasonData.map(s => s.wins));
  return (
    <div style={{ background:`linear-gradient(135deg, ${colors.primary}15, rgba(0,0,0,0.3))`,border:`1px solid ${colors.primary}33`,borderRadius:20,padding:32,marginBottom:40,animation:"slideUp 0.5s ease" }}>
      <h3 style={{ fontSize:22,fontWeight:800,color:"#fff",marginBottom:24 }}>{team.name} — Season Wins Breakdown</h3>
      <div style={{ display:"flex",gap:4,alignItems:"flex-end",height:120 }}>
        {seasonData.map((s,i) => (
          <div key={s.year} style={{ flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:4 }}>
            <div style={{ fontSize:10,color:colors.accent,fontWeight:700 }}>{s.wins}</div>
            <div style={{ width:"100%",background:`linear-gradient(180deg,${colors.accent},${colors.primary})`,borderRadius:"4px 4px 0 0",height:`${(s.wins/maxW)*90}px`,minHeight:4,transition:`height 0.6s cubic-bezier(0.34,1.56,0.64,1) ${i*0.06}s` }} />
            <div style={{ fontSize:10,color:"rgba(255,255,255,0.4)",transform:"rotate(-45deg)" }}>{s.year}</div>
          </div>
        ))}
      </div>
      <style>{`@keyframes slideUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </div>
  );
}

function H2HAnalysis({ t1, t2, setT1, setT2, teams }) {
  const key1 = `${t1}_vs_${t2}`;
  const key2 = `${t2}_vs_${t1}`;
  const data = H2H_DATA[key1] || H2H_DATA[key2];
  const t1Wins = data ? (H2H_DATA[key1] ? data.team1_wins : data.team2_wins) : 0;
  const t2Wins = data ? (H2H_DATA[key1] ? data.team2_wins : data.team1_wins) : 0;
  const total = data ? data.total_matches : 0;
  const c1 = teamColors(t1);
  const c2 = teamColors(t2);

  return (
    <div style={{ background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:20,padding:32 }}>
      <div style={{ display:"flex",gap:16,justifyContent:"center",marginBottom:32,flexWrap:"wrap" }}>
        <select value={t1} onChange={e => { if (e.target.value === t2) setT2(t1); setT1(e.target.value); }} style={{ background:"rgba(255,255,255,0.08)",border:"1px solid rgba(255,255,255,0.15)",borderRadius:8,color:"#fff",padding:"10px 16px",fontSize:13,cursor:"pointer" }}>
          {teams.map(t => <option key={t} value={t} style={{ background:"#1e293b" }}>{t}</option>)}
        </select>
        <div style={{ display:"flex",alignItems:"center",fontSize:20,fontWeight:800,color:"rgba(255,255,255,0.3)" }}>VS</div>
        <select value={t2} onChange={e => setT2(e.target.value)} style={{ background:"rgba(255,255,255,0.08)",border:"1px solid rgba(255,255,255,0.15)",borderRadius:8,color:"#fff",padding:"10px 16px",fontSize:13,cursor:"pointer" }}>
          {teams.filter(t => t !== t1).map(t => <option key={t} value={t} style={{ background:"#1e293b" }}>{t}</option>)}
        </select>
      </div>
      {data ? (
        <>
          <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16 }}>
            <div style={{ textAlign:"center" }}>
              <div style={{ fontSize:52,fontWeight:900,color:c1.accent }}>{t1Wins}</div>
              <div style={{ fontSize:12,color:"rgba(255,255,255,0.5)" }}>{t1.split(' ').slice(-2).join(' ')} Wins</div>
            </div>
            <div style={{ textAlign:"center" }}>
              <div style={{ fontSize:22,fontWeight:700,color:"rgba(255,255,255,0.4)" }}>{total}</div>
              <div style={{ fontSize:11,color:"rgba(255,255,255,0.3)" }}>Total Matches</div>
            </div>
            <div style={{ textAlign:"center" }}>
              <div style={{ fontSize:52,fontWeight:900,color:c2.accent }}>{t2Wins}</div>
              <div style={{ fontSize:12,color:"rgba(255,255,255,0.5)" }}>{t2.split(' ').slice(-2).join(' ')} Wins</div>
            </div>
          </div>
          <div style={{ height:12,borderRadius:6,overflow:"hidden",display:"flex",gap:2 }}>
            <div style={{ flex:t1Wins,background:`linear-gradient(90deg,${c1.primary},${c1.accent})`,transition:"flex 0.8s ease",borderRadius:"6px 0 0 6px" }} />
            <div style={{ flex:t2Wins,background:`linear-gradient(90deg,${c2.accent},${c2.primary})`,transition:"flex 0.8s ease",borderRadius:"0 6px 6px 0" }} />
          </div>
          <div style={{ display:"flex",justifyContent:"space-between",marginTop:8,fontSize:12,color:"rgba(255,255,255,0.4)" }}>
            <span>{Math.round(t1Wins/total*100)}% wins</span>
            <span>{Math.round(t2Wins/total*100)}% wins</span>
          </div>
        </>
      ) : (
        <div style={{ textAlign:"center",color:"rgba(255,255,255,0.4)",padding:32 }}>No head-to-head data for this matchup</div>
      )}
    </div>
  );
}

// 
// PLAYERS PAGE
// 
function PlayersPage() {
  const [tab, setTab] = useState("batting");
  const [compare1, setCompare1] = useState(BATTING_DATA[0].name);
  const [compare2, setCompare2] = useState(BATTING_DATA[1].name);
  const [ref, vis] = useIntersection(0.05);

  const batNames = BATTING_DATA.slice(0,200).map(b => b.name);

  return (
    <div ref={ref} style={{ minHeight:"100vh",background:"#020408",paddingTop:100,color:"#fff",fontFamily:"'Inter',sans-serif" }}>
      <div style={{ padding:"0 24px",maxWidth:1200,margin:"0 auto" }}>
        <SectionHeader title="Player Analytics" sub={`${META.players} players, ${YEARS}`} visible={vis} />
        <div style={{ display:"flex",gap:4,marginBottom:32 }}>
          {["batting","bowling","compare","all players"].map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ padding:"10px 24px",borderRadius:8,border:"none",cursor:"pointer",fontWeight:600,fontSize:13,background: tab===t ? "rgba(99,102,241,0.3)" : "rgba(255,255,255,0.05)",color: tab===t ? "#a5b4fc" : "rgba(255,255,255,0.5)",transition:"all 0.2s",textTransform:"capitalize" }}>{t}</button>
          ))}
        </div>
        {tab === "batting" && <BattingLeaderboard vis={vis} />}
        {tab === "bowling" && <BowlingLeaderboard vis={vis} />}
        {tab === "all players" && <AllPlayers seasons={SEASON_STATS.map(x => x.season)} />}
        {tab === "compare" && <PlayerCompare batNames={batNames} c1={compare1} c2={compare2} setC1={setCompare1} setC2={setCompare2} />}
      </div>
    </div>
  );
}

function BattingLeaderboard({ vis }) {
  const [hov, setHov] = useState(null);
  const maxRuns = BATTING_DATA[0].runs;
  return (
    <div>
      <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))",gap:12 }}>
        {BATTING_DATA.slice(0,12).map((p,i) => {
          const colors = teamColors(p.team);
          return (
            <div key={p.name} onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)}
              style={{ background: hov===i ? `linear-gradient(135deg,${colors.primary}22,rgba(255,255,255,0.03))` : "rgba(255,255,255,0.03)",border:`1px solid ${hov===i ? colors.primary+"55" : "rgba(255,255,255,0.07)"}`,borderRadius:14,padding:20,opacity:vis?1:0,transform:vis?(hov===i?"translateY(-4px)":"translateY(0)"):"translateY(30px)",transition:`opacity 0.5s ease ${i*0.04}s, transform 0.2s, border-color 0.2s, box-shadow 0.2s`,boxShadow:hov===i?`0 12px 30px ${colors.primary}33`:"none",cursor:"default" }}>
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12 }}>
                <div>
                  <div style={{ fontWeight:800,fontSize:15,color:"#fff" }}>{p.name}</div>
                  <div style={{ fontSize:11,color:colors.accent,marginTop:2 }}>{p.team?.split(' ').slice(-2).join(' ')}</div>
                </div>
                <div style={{ textAlign:"right" }}>
                  <div style={{ fontSize:26,fontWeight:900,color:colors.accent }}>{p.runs.toLocaleString()}</div>
                  <div style={{ fontSize:10,color:"rgba(255,255,255,0.4)" }}>Runs</div>
                </div>
              </div>
              <div style={{ height:4,background:"rgba(255,255,255,0.06)",borderRadius:2,marginBottom:12,overflow:"hidden" }}>
                <div style={{ height:"100%",width:`${(p.runs/maxRuns)*100}%`,background:`linear-gradient(90deg,${colors.primary},${colors.accent})`,borderRadius:2,transition:"width 1s ease" }} />
              </div>
              <div style={{ display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:6 }}>
                {[["Avg",p.average],["SR",p.strike_rate],["100s",p.hundreds],["50s",p.fifties]].map(([l,v]) => (
                  <div key={l} style={{ textAlign:"center",background:"rgba(0,0,0,0.2)",borderRadius:6,padding:"6px 4px" }}>
                    <div style={{ fontSize:13,fontWeight:700,color:hov===i?colors.accent:"rgba(255,255,255,0.85)",transition:"color 0.2s" }}>{v ?? "–"}</div>
                    <div style={{ fontSize:9,color:"rgba(255,255,255,0.3)" }}>{l}</div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function BowlingLeaderboard({ vis }) {
  const [hov, setHov] = useState(null);
  const maxW = BOWLING_DATA[0].wickets;
  return (
    <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))",gap:12 }}>
      {BOWLING_DATA.slice(0,12).map((p,i) => {
        const colors = teamColors(p.team);
        return (
          <div key={p.name} onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)}
            style={{ background: hov===i ? `linear-gradient(135deg,${colors.primary}22,rgba(255,255,255,0.03))` : "rgba(255,255,255,0.03)",border:`1px solid ${hov===i ? colors.primary+"55" : "rgba(255,255,255,0.07)"}`,borderRadius:14,padding:20,opacity:vis?1:0,transform:vis?(hov===i?"translateY(-4px)":"translateY(0)"):"translateY(30px)",transition:`opacity 0.5s ease ${i*0.04}s, transform 0.2s, border-color 0.2s, box-shadow 0.2s`,boxShadow:hov===i?`0 12px 30px ${colors.primary}33`:"none",cursor:"default" }}>
            <div style={{ display:"flex",justifyContent:"space-between",marginBottom:12 }}>
              <div>
                <div style={{ fontWeight:800,fontSize:15,color:"#fff" }}>{p.name}</div>
                <div style={{ fontSize:11,color:colors.accent,marginTop:2 }}>{p.team?.split(' ').slice(-2).join(' ')}</div>
              </div>
              <div style={{ textAlign:"right" }}>
                <div style={{ fontSize:26,fontWeight:900,color:colors.accent }}>{p.wickets}</div>
                <div style={{ fontSize:10,color:"rgba(255,255,255,0.4)" }}>Wickets</div>
              </div>
            </div>
            <div style={{ height:4,background:"rgba(255,255,255,0.06)",borderRadius:2,marginBottom:12,overflow:"hidden" }}>
              <div style={{ height:"100%",width:`${(p.wickets/maxW)*100}%`,background:`linear-gradient(90deg,${colors.primary},${colors.accent})`,borderRadius:2,transition:"width 1s ease" }} />
            </div>
            <div style={{ display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:6 }}>
              {[["Econ",p.economy],["Avg",p.average],["SR",p.strike_rate],["5W",p.five_wickets]].map(([l,v]) => (
                <div key={l} style={{ textAlign:"center",background:"rgba(0,0,0,0.2)",borderRadius:6,padding:"6px 4px" }}>
                  <div style={{ fontSize:13,fontWeight:700,color:hov===i?colors.accent:"rgba(255,255,255,0.85)",transition:"color 0.2s" }}>{v}</div>
                  <div style={{ fontSize:9,color:"rgba(255,255,255,0.3)" }}>{l}</div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function PlayerCompare({ batNames, c1, c2, setC1, setC2 }) {
  const p1 = BATTING_DATA.find(b => b.name === c1) || BATTING_DATA[0];
  const p2 = BATTING_DATA.find(b => b.name === c2) || BATTING_DATA[1];
  const metrics = [
    { label:"Runs", key:"runs", max: Math.max(p1.runs, p2.runs) },
    { label:"Avg", key:"average", max: Math.max(p1.average, p2.average) },
    { label:"SR", key:"strike_rate", max: Math.max(p1.strike_rate, p2.strike_rate) },
    { label:"100s", key:"hundreds", max: Math.max(p1.hundreds, p2.hundreds, 1) },
    { label:"50s", key:"fifties", max: Math.max(p1.fifties, p2.fifties, 1) },
    { label:"Sixes", key:"sixes", max: Math.max(p1.sixes, p2.sixes) },
    { label:"Fours", key:"fours", max: Math.max(p1.fours, p2.fours) },
    { label:"Matches", key:"matches", max: Math.max(p1.matches, p2.matches) },
  ];
  const c1col = teamColors(p1.team);
  const c2col = teamColors(p2.team);
  return (
    <div style={{ background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:20,padding:32 }}>
      <div style={{ display:"flex",gap:16,justifyContent:"center",marginBottom:40,flexWrap:"wrap" }}>
        <select value={c1} onChange={e => setC1(e.target.value)} style={{ background:"rgba(255,255,255,0.08)",border:`1px solid ${c1col.primary}66`,borderRadius:8,color:"#fff",padding:"10px 16px",fontSize:13 }}>
          {batNames.map(n => <option key={n} value={n} style={{ background:"#1e293b" }}>{n}</option>)}
        </select>
        <div style={{ padding:"10px 0",color:"rgba(255,255,255,0.3)",fontWeight:800,fontSize:16 }}>vs</div>
        <select value={c2} onChange={e => setC2(e.target.value)} style={{ background:"rgba(255,255,255,0.08)",border:`1px solid ${c2col.primary}66`,borderRadius:8,color:"#fff",padding:"10px 16px",fontSize:13 }}>
          {batNames.filter(n => n !== c1).map(n => <option key={n} value={n} style={{ background:"#1e293b" }}>{n}</option>)}
        </select>
      </div>
      {/* Player headers */}
      <div style={{ display:"grid",gridTemplateColumns:"1fr auto 1fr",gap:16,marginBottom:32,alignItems:"center" }}>
        <div style={{ background:`linear-gradient(135deg,${c1col.primary}22,transparent)`,border:`1px solid ${c1col.primary}33`,borderRadius:12,padding:20,textAlign:"center" }}>
          <div style={{ fontSize:20,fontWeight:900,color:c1col.accent }}>{p1.name}</div>
          <div style={{ fontSize:12,color:"rgba(255,255,255,0.4)",marginTop:4 }}>{p1.team?.split(' ').slice(-2).join(' ')}</div>
          <div style={{ fontSize:36,fontWeight:900,color:"#fff",marginTop:8 }}>{p1.runs.toLocaleString()}</div>
          <div style={{ fontSize:11,color:"rgba(255,255,255,0.4)" }}>Career Runs</div>
        </div>
        <div style={{ fontSize:28,fontWeight:900,color:"rgba(255,255,255,0.2)",textAlign:"center" }}></div>
        <div style={{ background:`linear-gradient(135deg,${c2col.primary}22,transparent)`,border:`1px solid ${c2col.primary}33`,borderRadius:12,padding:20,textAlign:"center" }}>
          <div style={{ fontSize:20,fontWeight:900,color:c2col.accent }}>{p2.name}</div>
          <div style={{ fontSize:12,color:"rgba(255,255,255,0.4)",marginTop:4 }}>{p2.team?.split(' ').slice(-2).join(' ')}</div>
          <div style={{ fontSize:36,fontWeight:900,color:"#fff",marginTop:8 }}>{p2.runs.toLocaleString()}</div>
          <div style={{ fontSize:11,color:"rgba(255,255,255,0.4)" }}>Career Runs</div>
        </div>
      </div>
      {/* Metric bars */}
      {metrics.map(m => {
        const v1 = Number(p1[m.key]) || 0;
        const v2 = Number(p2[m.key]) || 0;
        const pct1 = m.max > 0 ? (v1 / m.max) * 100 : 0;
        const pct2 = m.max > 0 ? (v2 / m.max) * 100 : 0;
        return (
          <div key={m.label} style={{ marginBottom:14 }}>
            <div style={{ display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:5 }}>
              <span style={{ color:c1col.accent,fontWeight:700,minWidth:60 }}>{v1}</span>
              <span style={{ color:"rgba(255,255,255,0.4)",fontSize:11 }}>{m.label}</span>
              <span style={{ color:c2col.accent,fontWeight:700,minWidth:60,textAlign:"right" }}>{v2}</span>
            </div>
            <div style={{ display:"flex",gap:4,alignItems:"center" }}>
              <div style={{ flex:1,display:"flex",justifyContent:"flex-end" }}>
                <div style={{ height:8,width:`${pct1}%`,background:`linear-gradient(90deg,${c1col.primary},${c1col.accent})`,borderRadius:4,transition:"width 0.8s ease" }} />
              </div>
              <div style={{ width:8 }} />
              <div style={{ flex:1 }}>
                <div style={{ height:8,width:`${pct2}%`,background:`linear-gradient(90deg,${c2col.accent},${c2col.primary})`,borderRadius:4,transition:"width 0.8s ease" }} />
              </div>
            </div>
          </div>
        );
      })}
      {/* Bowler comparison */}
      <div style={{ marginTop:40,paddingTop:32,borderTop:"1px solid rgba(255,255,255,0.06)" }}>
        <div style={{ fontSize:13,color:"rgba(255,255,255,0.5)",marginBottom:20,textAlign:"center" }}>Bowling Comparison</div>
        <BowlerCompare />
      </div>
    </div>
  );
}

function BowlerCompare() {
  const [b1, setB1] = useState(BOWLING_DATA[0].name);
  const [b2, setB2] = useState(BOWLING_DATA[1].name);
  const p1 = BOWLING_DATA.find(b => b.name === b1) || BOWLING_DATA[0];
  const p2 = BOWLING_DATA.find(b => b.name === b2) || BOWLING_DATA[1];
  const names = BOWLING_DATA.slice(0,200).map(b => b.name);
  const c1col = teamColors(p1.team);
  const c2col = teamColors(p2.team);
  const metrics = [
    { label:"Wickets", key:"wickets", max:Math.max(p1.wickets,p2.wickets) },
    { label:"Economy", key:"economy", max:Math.max(p1.economy,p2.economy) },
    { label:"Average", key:"average", max:Math.max(p1.average,p2.average) },
    { label:"Strike Rate", key:"strike_rate", max:Math.max(p1.strike_rate,p2.strike_rate) },
    { label:"Matches", key:"matches", max:Math.max(p1.matches,p2.matches) },
    { label:"5W Hauls", key:"five_wickets", max:Math.max(p1.five_wickets,p2.five_wickets,1) },
  ];
  return (
    <>
      <div style={{ display:"flex",gap:16,justifyContent:"center",marginBottom:28,flexWrap:"wrap" }}>
        <select value={b1} onChange={e => setB1(e.target.value)} style={{ background:"rgba(255,255,255,0.08)",border:`1px solid ${c1col.primary}66`,borderRadius:8,color:"#fff",padding:"8px 12px",fontSize:13 }}>
          {names.map(n => <option key={n} value={n} style={{ background:"#1e293b" }}>{n}</option>)}
        </select>
        <div style={{ padding:"8px 0",color:"rgba(255,255,255,0.3)",fontWeight:800 }}>vs</div>
        <select value={b2} onChange={e => setB2(e.target.value)} style={{ background:"rgba(255,255,255,0.08)",border:`1px solid ${c2col.primary}66`,borderRadius:8,color:"#fff",padding:"8px 12px",fontSize:13 }}>
          {names.filter(n => n !== b1).map(n => <option key={n} value={n} style={{ background:"#1e293b" }}>{n}</option>)}
        </select>
      </div>
      <div style={{ display:"grid",gridTemplateColumns:"1fr auto 1fr",gap:12,marginBottom:24,alignItems:"center" }}>
        <div style={{ background:`linear-gradient(135deg,${c1col.primary}22,transparent)`,border:`1px solid ${c1col.primary}33`,borderRadius:10,padding:16,textAlign:"center" }}>
          <div style={{ fontSize:15,fontWeight:800,color:c1col.accent }}>{p1.name}</div>
          <div style={{ fontSize:11,color:"rgba(255,255,255,0.4)",marginTop:2 }}>{p1.team?.split(' ').slice(-2).join(' ')}</div>
          <div style={{ fontSize:28,fontWeight:900,color:"#fff",marginTop:6 }}>{p1.wickets}</div>
          <div style={{ fontSize:10,color:"rgba(255,255,255,0.4)" }}>Best: {p1.best_figures}</div>
        </div>
        <div style={{ fontSize:20,color:"rgba(255,255,255,0.2)",textAlign:"center" }}></div>
        <div style={{ background:`linear-gradient(135deg,${c2col.primary}22,transparent)`,border:`1px solid ${c2col.primary}33`,borderRadius:10,padding:16,textAlign:"center" }}>
          <div style={{ fontSize:15,fontWeight:800,color:c2col.accent }}>{p2.name}</div>
          <div style={{ fontSize:11,color:"rgba(255,255,255,0.4)",marginTop:2 }}>{p2.team?.split(' ').slice(-2).join(' ')}</div>
          <div style={{ fontSize:28,fontWeight:900,color:"#fff",marginTop:6 }}>{p2.wickets}</div>
          <div style={{ fontSize:10,color:"rgba(255,255,255,0.4)" }}>Best: {p2.best_figures}</div>
        </div>
      </div>
      {metrics.map(m => {
        const v1 = Number(p1[m.key]) || 0;
        const v2 = Number(p2[m.key]) || 0;
        const pct1 = m.max > 0 ? (v1/m.max)*100 : 0;
        const pct2 = m.max > 0 ? (v2/m.max)*100 : 0;
        return (
          <div key={m.label} style={{ marginBottom:12 }}>
            <div style={{ display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:4 }}>
              <span style={{ color:c1col.accent,fontWeight:700,minWidth:60 }}>{typeof v1==='number'&&v1%1!==0?v1.toFixed(2):v1}</span>
              <span style={{ color:"rgba(255,255,255,0.4)",fontSize:11 }}>{m.label}</span>
              <span style={{ color:c2col.accent,fontWeight:700,minWidth:60,textAlign:"right" }}>{typeof v2==='number'&&v2%1!==0?v2.toFixed(2):v2}</span>
            </div>
            <div style={{ display:"flex",gap:4 }}>
              <div style={{ flex:1,display:"flex",justifyContent:"flex-end" }}>
                <div style={{ height:6,width:`${pct1}%`,background:`linear-gradient(90deg,${c1col.primary},${c1col.accent})`,borderRadius:3,transition:"width 0.8s ease" }} />
              </div>
              <div style={{ width:6 }} />
              <div style={{ flex:1 }}>
                <div style={{ height:6,width:`${pct2}%`,background:`linear-gradient(90deg,${c2col.accent},${c2col.primary})`,borderRadius:3,transition:"width 0.8s ease" }} />
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}

// ═══════════════════════════════════════════════════════════
// CHAMPION PREDICTOR PANEL — self-contained, free-type year
// ═══════════════════════════════════════════════════════════
const NEXT = model.next_season;
const PAST = Object.fromEntries(CHAMPIONS_HISTORY.map(c => [c.year, c.team]));

function ChampionPredictorPanel({ vis }) {
  const [yearInput, setYearInput] = useState(String(NEXT));
  const [yearError, setYearError] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [phase, setPhase] = useState(0);
  const [result, setResult] = useState(null);
  const inputRef = useRef(null);

  const parsedYear = parseInt(yearInput, 10);
  const isHistoric = parsedYear in PAST;
  const isFuture = parsedYear === NEXT;
  const isValid = (isHistoric || isFuture) && yearInput.length === 4;

  const validate = (val) => {
    const y = parseInt(val, 10);
    if (!val || val.length < 4) { setYearError("Enter a 4-digit year"); return false; }
    if (isNaN(y)) { setYearError("Must be a number"); return false; }
    if (y < 2008) { setYearError("IPL started in 2008"); return false; }
    if (y > NEXT) { setYearError(`The forecast only covers ${NEXT}`); return false; }
    if (y !== NEXT && !(y in PAST)) { setYearError("No result on record"); return false; }
    setYearError(""); return true;
  };

  const handleInput = (e) => {
    const val = e.target.value.replace(/[^0-9]/g, "").slice(0, 4);
    setYearInput(val);
    if (val.length === 4) validate(val); else setYearError("");
    setResult(null);
  };

  const run = async () => {
    if (!validate(yearInput) || loading) return;
    setResult(null); setLoading(true); setPhase(1);
    await new Promise(r => setTimeout(r, 700));
    setPhase(2);
    await new Promise(r => setTimeout(r, 900));
    setPhase(3);

    const chances = model.title_chances;
    const before = model.title_history.find(h => h.season === parsedYear);
    setPhase(4);
    setResult(isHistoric ? {
      champion: PAST[parsedYear], probability: 100,
      reasoning: before
        ? `${PAST[parsedYear]} won in ${parsedYear}. Using only earlier seasons, the model had them ranked ${before.rank} of ${before.teams} before it began, with a ${before.probability}% chance.`
        : `${PAST[parsedYear]} won in ${parsedYear}.`,
    } : {
      champion: chances[0].team, probability: chances[0].champion_probability, confidence: "Forecast",
      reasoning: `From ${(20000).toLocaleString()} simulated seasons using each team's current rating. ${model.season_started ? "It does not use this season's points table." : "It does not know about auction or squad changes."}`,
      top_teams: chances.map(t => ({ team: t.team, prob: t.champion_probability })),
    });
    setLoading(false);
  };

  const borderColor = yearError ? "rgba(239,68,68,0.6)" : isFocused ? "rgba(251,191,36,0.7)" : "rgba(255,255,255,0.1)";
  const hintColor = yearError ? "rgba(239,68,68,0.8)" : isHistoric ? "rgba(74,222,128,0.8)" : isFuture ? "rgba(251,191,36,0.7)" : "rgba(255,255,255,0.3)";
  const hintText = yearError || (yearInput.length < 4 ? `Type any year from ${META.first_season} to ${NEXT}` : isHistoric ? "Historical season — actual result on record" : isFuture ? "Forecast from current team ratings" : "");

  return (
    <div style={{ background:"rgba(255,255,255,0.02)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:20,padding:28,opacity:vis?1:0,transform:vis?"translateY(0)":"translateY(30px)",transition:"all 0.6s ease 0.15s" }}>
      <div style={{ fontSize:11,letterSpacing:3,color:"rgba(251,191,36,0.8)",textTransform:"uppercase",fontWeight:600,marginBottom:8 }}>Champion Predictor</div>
      <h3 style={{ fontSize:20,fontWeight:800,color:"#fff",margin:"0 0 24px" }}>Who Lifts the Trophy?</h3>

      {/* Free-type year input */}
      <div style={{ marginBottom:20 }}>
        <div style={{ fontSize:11,color:"rgba(255,255,255,0.4)",marginBottom:8,letterSpacing:1 }}>Type any IPL season year ({META.first_season} – {NEXT})</div>
        <div style={{ position:"relative" }}>
          <input
            ref={inputRef}
            type="text"
            inputMode="numeric"
            placeholder={String(NEXT)}
            value={yearInput}
            onChange={handleInput}
            onFocus={() => setIsFocused(true)}
            onBlur={() => { setIsFocused(false); if (yearInput.length===4) validate(yearInput); }}
            onKeyDown={e => { if (e.key==="Enter" && isValid) run(); }}
            disabled={loading}
            style={{ width:"100%",boxSizing:"border-box",background:"rgba(0,0,0,0.5)",border:`1.5px solid ${borderColor}`,borderRadius:10,color:"#fff",padding:"16px 52px 16px 18px",fontSize:26,fontWeight:900,letterSpacing:6,outline:"none",transition:"border-color 0.25s, box-shadow 0.25s",boxShadow:isFocused?`0 0 0 3px rgba(251,191,36,0.1)`:"none",caretColor:"#f59e0b",fontFamily:"monospace" }}
          />
          {yearInput.length===4 && !yearError && (
            <div style={{ position:"absolute",right:12,top:"50%",transform:"translateY(-50%)",fontSize:10,fontWeight:700,color:isHistoric?"rgba(74,222,128,0.9)":"rgba(251,191,36,0.9)",letterSpacing:1,textTransform:"uppercase",padding:"3px 7px",background:isHistoric?"rgba(74,222,128,0.1)":"rgba(251,191,36,0.1)",borderRadius:4,border:`1px solid ${isHistoric?"rgba(74,222,128,0.25)":"rgba(251,191,36,0.25)"}` }}>
              {isHistoric ? "Historical" : "Future"}
            </div>
          )}
        </div>
        <div style={{ fontSize:11,color:hintColor,marginTop:7,minHeight:16,transition:"color 0.2s" }}>{hintText}</div>
      </div>

      {/* Probabilities preview */}
      <div style={{ marginBottom:20 }}>
        <div style={{ fontSize:11,color:"rgba(255,255,255,0.3)",marginBottom:10,letterSpacing:1 }}>{NEXT} Title Chances</div>
        {model.title_chances.slice(0,6).map(p => {
          const colors = teamColors(p.team);
          const dp = p.champion_probability.toFixed(1);
          return (
            <div key={p.team} style={{ marginBottom:7 }}>
              <div style={{ display:"flex",justifyContent:"space-between",fontSize:11,marginBottom:3 }}>
                <span style={{ color:"rgba(255,255,255,0.6)" }}>{p.team.split(' ').slice(-2).join(' ')}</span>
                <span style={{ color:colors.accent,fontWeight:700 }}>{dp}%</span>
              </div>
              <div style={{ height:3,background:"rgba(255,255,255,0.05)",borderRadius:2,overflow:"hidden" }}>
                <div style={{ height:"100%",width:`${Math.min(100,parseFloat(dp)*3.2)}%`,background:`linear-gradient(90deg,${colors.primary},${colors.accent})`,borderRadius:2,transition:"width 0.5s ease" }} />
              </div>
            </div>
          );
        })}
      </div>

      <button
        onClick={run}
        disabled={loading || !isValid}
        style={{ width:"100%",padding:"14px",borderRadius:10,border:"none",cursor:(loading||!isValid)?"not-allowed":"pointer",fontWeight:700,fontSize:14,background:loading?"rgba(251,191,36,0.15)":!isValid?"rgba(255,255,255,0.04)":"linear-gradient(135deg,#d97706,#f59e0b)",color:loading?"rgba(255,255,255,0.4)":!isValid?"rgba(255,255,255,0.2)":"#000",transition:"all 0.2s",boxShadow:(loading||!isValid)?"none":"0 0 20px rgba(245,158,11,0.25)" }}
        onMouseEnter={e => { if(!loading&&isValid) e.currentTarget.style.transform="scale(1.02)"; }}
        onMouseLeave={e => { e.currentTarget.style.transform="scale(1)"; }}>
        {loading ? <PredictingAnimation phase={phase} color="#f59e0b" /> : !isValid ? (yearInput.length < 4 ? "Enter a year above" : yearError || "Invalid year") : (isHistoric ? `Show ${yearInput} Champion` : `Predict ${yearInput} Champion`)}
      </button>

      {result && <ChampResult result={result} year={yearInput} isHistoric={isHistoric} />}
    </div>
  );
}

// 
// PREDICT PAGE  
// 
function PredictPage() {
  const [ref, vis] = useIntersection(0.05);
  const [matchForm, setMatchForm] = useState({ team1:ACTIVE_TEAMS[0],team2:ACTIVE_TEAMS[1],venue:GROUNDS[0].name,toss_winner:ACTIVE_TEAMS[0],toss_decision:"field" });
  const [matchResult, setMatchResult] = useState(null);
  const [matchLoading, setMatchLoading] = useState(false);
  const [matchPhase, setMatchPhase] = useState(0);

  // The two teams stay different, and the toss winner is always one of them.
  const pickTeam = (key, team) => {
    setMatchResult(null);
    setMatchForm(f => {
      const other = key === "team1" ? "team2" : "team1";
      const next = { ...f, [key]: team, [other]: f[other] === team ? f[key] : f[other] };
      return { ...next, toss_winner: [next.team1, next.team2].includes(f.toss_winner) ? f.toss_winner : team };
    });
  };

  const runMatchPredict = async () => {
    if (matchLoading) return;
    setMatchResult(null);
    setMatchLoading(true);
    setMatchPhase(1);
    await new Promise(r => setTimeout(r, 800));
    setMatchPhase(2);
    await new Promise(r => setTimeout(r, 800));
    setMatchPhase(3);

    setMatchPhase(4);
    setMatchResult(predictMatch(model, matchForm, H2H_DATA, VENUES));
    setMatchLoading(false);
  };

  return (
    <div ref={ref} style={{ minHeight:"100vh",background:"#020408",paddingTop:100,color:"#fff",fontFamily:"'Inter',sans-serif" }}>
      <div style={{ padding:"0 24px",maxWidth:900,margin:"0 auto" }}>
        <SectionHeader title="Predictions" sub={`Trained on ${META.seasons} seasons of IPL results`} visible={vis} />
        <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:24 }}>
          {/* Match Winner */}
          <div style={{ background:"rgba(255,255,255,0.02)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:20,padding:28,opacity:vis?1:0,transform:vis?"translateY(0)":"translateY(30px)",transition:"all 0.6s ease" }}>
            <div style={{ fontSize:11,letterSpacing:3,color:"rgba(99,102,241,0.8)",textTransform:"uppercase",fontWeight:600,marginBottom:8 }}>Match Predictor</div>
            <h3 style={{ fontSize:20,fontWeight:800,color:"#fff",margin:"0 0 24px" }}>Who Will Win?</h3>
            {["team1","team2"].map(key => (
              <div key={key} style={{ marginBottom:12 }}>
                <div style={{ fontSize:11,color:"rgba(255,255,255,0.4)",marginBottom:6 }}>{key==="team1"?"Team 1":"Team 2"}</div>
                <select value={matchForm[key]} onChange={e => pickTeam(key, e.target.value)}
                  style={{ width:"100%",background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.12)",borderRadius:8,color:"#fff",padding:"10px 12px",fontSize:13,cursor:"pointer" }}
                  disabled={matchLoading}>
                  {ACTIVE_TEAMS.map(t => <option key={t} value={t} style={{ background:"#1e293b" }}>{t}</option>)}
                </select>
              </div>
            ))}
            <div style={{ marginBottom:12 }}>
              <div style={{ fontSize:11,color:"rgba(255,255,255,0.4)",marginBottom:6 }}>Venue</div>
              <select value={matchForm.venue} onChange={e => setMatchForm(p => ({...p,venue:e.target.value}))}
                style={{ width:"100%",background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.12)",borderRadius:8,color:"#fff",padding:"10px 12px",fontSize:13 }}
                disabled={matchLoading}>
                {GROUNDS.map(v => <option key={v.name} value={v.name} style={{ background:"#1e293b" }}>{v.name}</option>)}
              </select>
            </div>
            <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:20 }}>
              <div>
                <div style={{ fontSize:11,color:"rgba(255,255,255,0.4)",marginBottom:6 }}>Toss Winner</div>
                <select value={matchForm.toss_winner} onChange={e => setMatchForm(p => ({...p,toss_winner:e.target.value}))}
                  style={{ width:"100%",background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.12)",borderRadius:8,color:"#fff",padding:"10px 8px",fontSize:12 }}
                  disabled={matchLoading}>
                  <option value={matchForm.team1} style={{ background:"#1e293b" }}>{matchForm.team1.split(' ').slice(-2).join(' ')}</option>
                  <option value={matchForm.team2} style={{ background:"#1e293b" }}>{matchForm.team2.split(' ').slice(-2).join(' ')}</option>
                </select>
              </div>
              <div>
                <div style={{ fontSize:11,color:"rgba(255,255,255,0.4)",marginBottom:6 }}>Decision</div>
                <select value={matchForm.toss_decision} onChange={e => setMatchForm(p => ({...p,toss_decision:e.target.value}))}
                  style={{ width:"100%",background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.12)",borderRadius:8,color:"#fff",padding:"10px 8px",fontSize:12 }}
                  disabled={matchLoading}>
                  <option value="bat" style={{ background:"#1e293b" }}>Bat First</option>
                  <option value="field" style={{ background:"#1e293b" }}>Field First</option>
                </select>
              </div>
            </div>
            <button onClick={runMatchPredict} disabled={matchLoading}
              style={{ width:"100%",padding:"14px",borderRadius:10,border:"none",cursor:matchLoading?"wait":"pointer",fontWeight:700,fontSize:14,background: matchLoading ? "rgba(99,102,241,0.3)" : "linear-gradient(135deg,#6366f1,#8b5cf6)",color:"#fff",transition:"all 0.2s",boxShadow:matchLoading?"none":"0 0 20px rgba(99,102,241,0.3)" }}
              onMouseEnter={e => { if(!matchLoading) e.target.style.transform="scale(1.02)"; }}
              onMouseLeave={e => { e.target.style.transform="scale(1)"; }}>
              {matchLoading ? <PredictingAnimation phase={matchPhase} /> : "Predict Match Winner"}
            </button>
            {matchResult && <MatchResult result={matchResult} team1={matchForm.team1} team2={matchForm.team2} />}
          </div>

          {/* Champion Predictor */}
          <ChampionPredictorPanel vis={vis} />

        </div>
        {model.test && (
          <p style={{ fontSize:12,color:"rgba(255,255,255,0.5)",lineHeight:1.7,padding:"24px 0 60px",maxWidth:720 }}>
            How good is it? Tested on {model.test.matches} matches from {model.test.seasons[0]}–{model.test.seasons.at(-1)}, each season predicted using only earlier ones, it picked the winner {model.test.accuracy}% of the time. Always picking the toss winner gets {model.test.toss_winner_accuracy}%. {model.test.accuracy < 53 ? "That is about the same as a coin flip: IPL teams are very evenly matched, so past results say little about the next one." : "T20 results are hard to predict, so treat this as a guide."}
          </p>
        )}
      </div>
    </div>
  );
}

function PredictingAnimation({ phase, color = "#a5b4fc" }) {
  const msgs = ["Locking inputs...","Scanning match data...","Running the model...","Generating prediction..."];
  return (
    <span style={{ display:"flex",alignItems:"center",justifyContent:"center",gap:10,color }}>
      <span style={{ animation:"spinBall 0.6s linear infinite",display:"inline-block",width:14,height:14,borderRadius:"50%",background:"radial-gradient(circle at 35% 35%, #ff6666, #cc1111)",flexShrink:0 }}></span>
      <span>{msgs[Math.min(phase,3)] || msgs[0]}</span>
      <style>{`@keyframes spinBall{from{transform:rotate(0)}to{transform:rotate(360deg)}}`}</style>
    </span>
  );
}

function MatchResult({ result, team1, team2 }) {
  const winColors = teamColors(result.winner);
  return (
    <div style={{ marginTop:20,background:`linear-gradient(135deg,${winColors.primary}22,rgba(0,0,0,0.4))`,border:`1px solid ${winColors.primary}55`,borderRadius:14,padding:20,animation:"revealCard 0.6s cubic-bezier(0.34,1.56,0.64,1)" }}>
      <div style={{ textAlign:"center",marginBottom:16 }}>
        <div style={{ fontSize:11,color:"rgba(255,255,255,0.5)",marginBottom:6 }}>PREDICTION</div>
        <div style={{ fontSize:22,fontWeight:900,color:winColors.accent }}>{result.winner}</div>
        <div style={{ fontSize:13,color:"rgba(255,255,255,0.5)" }}>is more likely to win ({result.confidence})</div>
      </div>
      {/* Probability ring */}
      <div style={{ display:"flex",justifyContent:"center",gap:20,marginBottom:16 }}>
        <div style={{ textAlign:"center" }}>
          <div style={{ fontSize:36,fontWeight:900,color:winColors.accent }}>{result.winner_prob}%</div>
          <div style={{ fontSize:11,color:"rgba(255,255,255,0.4)" }}>{result.winner?.split(' ').slice(-1)} wins</div>
        </div>
        <div style={{ fontSize:20,color:"rgba(255,255,255,0.2)",alignSelf:"center" }}>vs</div>
        <div style={{ textAlign:"center" }}>
          <div style={{ fontSize:36,fontWeight:900,color:"rgba(255,255,255,0.4)" }}>{result.loser_prob}%</div>
          <div style={{ fontSize:11,color:"rgba(255,255,255,0.4)" }}>{(result.winner===team1?team2:team1)?.split(' ').slice(-1)} wins</div>
        </div>
      </div>
      <div style={{ height:8,borderRadius:4,overflow:"hidden",display:"flex",marginBottom:16 }}>
        <div style={{ flex:result.winner_prob,background:`linear-gradient(90deg,${winColors.primary},${winColors.accent})` }} />
        <div style={{ flex:result.loser_prob,background:"rgba(255,255,255,0.08)" }} />
      </div>
      {result.key_factors?.length > 0 && (
        <div>
          <div style={{ fontSize:11,color:"rgba(255,255,255,0.4)",marginBottom:8 }}>Key Factors</div>
          {result.key_factors.map((f,i) => (
            <div key={i} style={{ fontSize:12,color:"rgba(255,255,255,0.7)",padding:"4px 0",borderBottom:"1px solid rgba(255,255,255,0.05)",display:"flex",gap:8 }}>
              <span style={{ color:winColors.accent }}>→</span>{f}
            </div>
          ))}
        </div>
      )}
      <style>{`@keyframes revealCard{from{opacity:0;transform:scale(0.95) translateY(10px)}to{opacity:1;transform:scale(1) translateY(0)}}`}</style>
    </div>
  );
}

function ChampResult({ result, year, isHistoric }) {
  const champColors = teamColors(result.champion);
  const confirmedColors = { primary:"rgba(74,222,128,0.15)", accent:"rgba(74,222,128,0.9)", border:"rgba(74,222,128,0.35)" };
  const [particles, setParticles] = useState([]);
  useEffect(() => {
    setParticles(Array.from({length:20}).map((_,i) => ({ id:i, x:Math.random()*100, delay:Math.random()*1, dur:1+Math.random() })));
  }, [result]);

  const showProbBar = !isHistoric || result.probability < 100;

  return (
    <div style={{ marginTop:20,background: isHistoric ? `linear-gradient(135deg,rgba(74,222,128,0.08),rgba(0,0,0,0.5))` : `linear-gradient(135deg,${champColors.primary}22,rgba(0,0,0,0.4))`,border:`1px solid ${isHistoric ? "rgba(74,222,128,0.3)" : champColors.primary+"55"}`,borderRadius:14,padding:20,position:"relative",overflow:"hidden",animation:"revealCard 0.6s cubic-bezier(0.34,1.56,0.64,1)" }}>
      {particles.map(p => (
        <div key={p.id} style={{ position:"absolute",left:`${p.x}%`,top:"100%",width:4,height:4,borderRadius:"50%",background:`hsl(${isHistoric?120:40+p.id*15},90%,60%)`,animation:`confetti ${p.dur}s ease ${p.delay}s forwards`,pointerEvents:"none" }} />
      ))}
      {/* Header row with year badge */}
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16 }}>
        <div style={{ fontSize:11,color:"rgba(255,255,255,0.4)",letterSpacing:3,textTransform:"uppercase" }}>IPL {year} Champion</div>
        <div style={{ fontSize:10,fontWeight:700,letterSpacing:1,textTransform:"uppercase",padding:"3px 9px",borderRadius:4,
          background: isHistoric ? "rgba(74,222,128,0.12)" : "rgba(251,191,36,0.1)",
          color: isHistoric ? "rgba(74,222,128,0.9)" : "rgba(251,191,36,0.85)",
          border: `1px solid ${isHistoric ? "rgba(74,222,128,0.25)" : "rgba(251,191,36,0.2)"}` }}>
          {isHistoric ? "Confirmed" : result.confidence || "Predicted"}
        </div>
      </div>

      <div style={{ textAlign:"center",marginBottom:16 }}>
        <div style={{ width:48,height:48,margin:"0 auto",animation:"trophyBounce 0.8s cubic-bezier(0.34,1.56,0.64,1)" }}>
          <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style={{width:"100%",height:"100%"}}>
            <path d="M14 4h20v16a10 10 0 01-20 0V4z" fill={isHistoric ? "rgba(74,222,128,0.9)" : champColors.accent} fillOpacity="0.9"/>
            <path d="M8 6h6v10a6 6 0 01-6 0V6z" fill={isHistoric ? "rgba(74,222,128,0.5)" : champColors.primary} fillOpacity="0.7"/>
            <path d="M34 6h6v10a6 6 0 01-6 0V6z" fill={isHistoric ? "rgba(74,222,128,0.5)" : champColors.primary} fillOpacity="0.7"/>
            <rect x="19" y="28" width="10" height="6" rx="1" fill={isHistoric ? "rgba(74,222,128,0.9)" : champColors.accent} fillOpacity="0.8"/>
            <rect x="14" y="34" width="20" height="4" rx="2" fill={isHistoric ? "rgba(74,222,128,0.9)" : champColors.accent}/>
          </svg>
        </div>
        <div style={{ fontSize:22,fontWeight:900,color: isHistoric ? "rgba(74,222,128,0.95)" : champColors.accent,marginTop:12 }}>{result.champion}</div>
        {showProbBar && (
          <>
            <div style={{ fontSize:32,fontWeight:900,color:"#fff",marginTop:6 }}>{result.probability}%</div>
            <div style={{ fontSize:11,color:"rgba(255,255,255,0.4)" }}>{isHistoric ? "Historical win probability" : "Championship probability"}</div>
          </>
        )}
      </div>

      {showProbBar && (
        <div style={{ height:6,borderRadius:3,overflow:"hidden",background:"rgba(255,255,255,0.06)",marginBottom:16 }}>
          <div style={{ height:"100%",width:`${Math.min(result.probability,100)}%`,background: isHistoric ? "linear-gradient(90deg,rgba(74,222,128,0.5),rgba(74,222,128,0.9))" : `linear-gradient(90deg,${champColors.primary},${champColors.accent})`,borderRadius:3,animation:"barGrow 1s ease 0.5s both" }} />
        </div>
      )}

      {result.top_teams?.length > 0 && !isHistoric && (
        <div style={{ marginBottom:16 }}>
          <div style={{ fontSize:11,color:"rgba(255,255,255,0.4)",marginBottom:10 }}>Top Contenders</div>
          {result.top_teams.slice(0,5).map((t) => {
            const tc = teamColors(t.team);
            return (
              <div key={t.team} style={{ display:"flex",alignItems:"center",gap:10,marginBottom:7 }}>
                <div style={{ fontSize:11,color:"rgba(255,255,255,0.6)",flex:1,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis" }}>{t.team.split(' ').slice(-2).join(' ')}</div>
                <div style={{ flex:2,height:5,background:"rgba(255,255,255,0.06)",borderRadius:3,overflow:"hidden" }}>
                  <div style={{ height:"100%",width:`${Math.min(100,t.prob*2.5)}%`,background:`linear-gradient(90deg,${tc.primary},${tc.accent})`,borderRadius:3,transition:"width 0.8s ease" }} />
                </div>
                <div style={{ fontSize:11,color:tc.accent,fontWeight:700,minWidth:36,textAlign:"right" }}>{t.prob}%</div>
              </div>
            );
          })}
        </div>
      )}

      {result.reasoning && (
        <div style={{ padding:"12px",background:"rgba(0,0,0,0.3)",borderRadius:8,fontSize:12,color:"rgba(255,255,255,0.6)",lineHeight:1.7,borderLeft:`2px solid ${isHistoric?"rgba(74,222,128,0.4)":champColors.primary+"88"}` }}>
          {result.reasoning}
        </div>
      )}
      <style>{`
        @keyframes revealCard{from{opacity:0;transform:scale(0.95) translateY(10px)}to{opacity:1;transform:scale(1) translateY(0)}}
        @keyframes trophyBounce{from{transform:scale(0) rotate(-20deg)}to{transform:scale(1) rotate(0)}}
        @keyframes barGrow{from{width:0%}to{width:${Math.min(result?.probability||0,100)}%}}
        @keyframes confetti{to{top:0%;opacity:0;transform:translateY(-100px) rotate(720deg)}}
      `}</style>
    </div>
  );
}

// 
// APP ROOT
// 
export default function App() {
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState("Dashboard");

  if (loading) return <LoadingScreen onDone={() => setLoading(false)} />;

  return (
    <div style={{ fontFamily:"'Inter',-apple-system,sans-serif",background:"#020408",minHeight:"100vh" }}>
      <Nav page={page} setPage={setPage} />
      {page === "Dashboard" && <Dashboard setPage={setPage} />}
      {page === "Teams" && <TeamsPage />}
      {page === "Players" && <PlayersPage />}
      {page === "Predict" && <PredictPage />}
      <footer style={{ background:"#020408",color:"rgba(255,255,255,0.5)",fontSize:12,textAlign:"center",padding:"32px 24px",lineHeight:1.8 }}>
        Data up to {shortDate(META.last_match)}, last checked {shortDate(META.checked)}. Contains information from <a href="https://cricsheet.org" style={{ color:"#a5b4fc" }}>Cricsheet</a>, made available under the <a href="https://opendatacommons.org/licenses/by/1-0/" style={{ color:"#a5b4fc" }}>ODC Attribution License</a>.
      </footer>
    </div>
  );
}