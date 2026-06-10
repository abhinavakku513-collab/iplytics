import { useState, useEffect, useRef, useCallback } from "react";

// 
// EMBEDDED IPL DATA (processed from real datasets)
// 
const TEAM_STATS = {"Royal Challengers Bangalore":{"name":"Royal Challengers Bangalore","total_matches":195,"wins":91,"win_percentage":46.67,"toss_wins":87,"toss_win_rate":44.62,"bat_first_wins":38,"field_first_wins":51,"season_wins":{"2008":4,"2009":9,"2010":8,"2011":10,"2012":8,"2013":9,"2014":5,"2015":8,"2016":9,"2017":3,"2018":6,"2019":5,"2020":7}},"Punjab Kings":{"name":"Punjab Kings","total_matches":190,"wins":88,"win_percentage":46.32,"toss_wins":95,"toss_win_rate":50.0,"bat_first_wins":38,"field_first_wins":48,"season_wins":{"2008":6,"2009":9,"2010":5,"2011":6,"2012":6,"2013":8,"2014":7,"2015":7,"2016":6,"2017":7,"2018":6,"2019":6,"2020":9}},"Delhi Capitals":{"name":"Delhi Capitals","total_matches":192,"wins":86,"win_percentage":44.79,"toss_wins":96,"toss_win_rate":50.0,"bat_first_wins":37,"field_first_wins":47,"season_wins":{"2008":7,"2009":6,"2010":5,"2011":5,"2012":5,"2013":5,"2014":5,"2015":5,"2016":4,"2017":4,"2018":5,"2019":9,"2020":8}},"Mumbai Indians":{"name":"Mumbai Indians","total_matches":197,"wins":120,"win_percentage":60.91,"toss_wins":95,"toss_win_rate":48.22,"bat_first_wins":50,"field_first_wins":68,"season_wins":{"2008":7,"2009":6,"2010":7,"2011":7,"2012":10,"2013":11,"2014":5,"2015":10,"2016":7,"2017":10,"2018":6,"2019":9,"2020":9}},"Kolkata Knight Riders":{"name":"Kolkata Knight Riders","total_matches":195,"wins":99,"win_percentage":50.77,"toss_wins":101,"toss_win_rate":51.79,"bat_first_wins":46,"field_first_wins":52,"season_wins":{"2008":6,"2009":6,"2010":6,"2011":6,"2012":11,"2013":6,"2014":10,"2015":5,"2016":9,"2017":8,"2018":6,"2019":6,"2020":7}},"Rajasthan Royals":{"name":"Rajasthan Royals","total_matches":158,"wins":81,"win_percentage":51.27,"toss_wins":75,"toss_win_rate":47.47,"bat_first_wins":35,"field_first_wins":45,"season_wins":{"2008":11,"2009":7,"2010":7,"2011":7,"2012":0,"2013":0,"2015":6,"2016":0,"2018":7,"2019":5,"2020":6}},"Chennai Super Kings":{"name":"Chennai Super Kings","total_matches":178,"wins":106,"win_percentage":59.55,"toss_wins":87,"toss_win_rate":48.88,"bat_first_wins":48,"field_first_wins":57,"season_wins":{"2008":9,"2009":7,"2010":11,"2011":9,"2012":10,"2013":11,"2014":7,"2015":9,"2016":0,"2017":0,"2018":9,"2019":9,"2020":7}},"Sunrisers Hyderabad":{"name":"Sunrisers Hyderabad","total_matches":148,"wins":66,"win_percentage":44.59,"toss_wins":68,"toss_win_rate":45.95,"bat_first_wins":26,"field_first_wins":39,"season_wins":{"2008":2,"2009":2,"2013":5,"2014":8,"2015":7,"2016":9,"2017":6,"2018":5,"2019":6,"2020":5}}};

const SEASON_STATS = [{"season":2008,"matches":58,"runs":68430,"wickets":606,"sixes":411,"fours":5842,"avg_runs_per_match":1179.83,"champion":"Rajasthan Royals","top_batsman":{"name":"SE Marsh","runs":616},"top_bowler":{"name":"SL Malinga","wickets":23}},{"season":2009,"matches":57,"runs":64568,"wickets":623,"sixes":415,"fours":5573,"avg_runs_per_match":1132.77,"champion":"Deccan Chargers","top_batsman":{"name":"ML Hayden","runs":572},"top_bowler":{"name":"RP Singh","wickets":23}},{"season":2010,"matches":60,"runs":71018,"wickets":634,"sixes":522,"fours":5881,"avg_runs_per_match":1183.63,"champion":"Chennai Super Kings","top_batsman":{"name":"SK Raina","runs":520},"top_bowler":{"name":"PP Chawla","wickets":21}},{"season":2011,"matches":73,"runs":85490,"wickets":767,"sixes":688,"fours":6913,"avg_runs_per_match":1170.41,"champion":"Chennai Super Kings","top_batsman":{"name":"CH Gayle","runs":608},"top_bowler":{"name":"SL Malinga","wickets":28}},{"season":2012,"matches":76,"runs":91720,"wickets":811,"sixes":688,"fours":7488,"avg_runs_per_match":1207.11,"champion":"Kolkata Knight Riders","top_batsman":{"name":"CH Gayle","runs":733},"top_bowler":{"name":"SL Malinga","wickets":24}},{"season":2013,"matches":76,"runs":91524,"wickets":810,"sixes":789,"fours":7198,"avg_runs_per_match":1204.26,"champion":"Mumbai Indians","top_batsman":{"name":"M Hussey","runs":733},"top_bowler":{"name":"DJ Bravo","wickets":32}},{"season":2014,"matches":60,"runs":69516,"wickets":623,"sixes":583,"fours":5395,"avg_runs_per_match":1158.6,"champion":"Kolkata Knight Riders","top_batsman":{"name":"RV Uthappa","runs":660},"top_bowler":{"name":"MG Johnson","wickets":22}},{"season":2015,"matches":59,"runs":64742,"wickets":622,"sixes":518,"fours":5072,"avg_runs_per_match":1097.32,"champion":"Mumbai Indians","top_batsman":{"name":"DA Warner","runs":562},"top_bowler":{"name":"DW Steyn","wickets":22}},{"season":2016,"matches":60,"runs":71308,"wickets":601,"sixes":595,"fours":5517,"avg_runs_per_match":1188.47,"champion":"Sunrisers Hyderabad","top_batsman":{"name":"V Kohli","runs":973},"top_bowler":{"name":"B Kumar","wickets":23}},{"season":2017,"matches":59,"runs":67682,"wickets":587,"sixes":544,"fours":5100,"avg_runs_per_match":1147.15,"champion":"Mumbai Indians","top_batsman":{"name":"DA Warner","runs":641},"top_bowler":{"name":"B Kumar","wickets":26}},{"season":2018,"matches":60,"runs":70444,"wickets":596,"sixes":561,"fours":5279,"avg_runs_per_match":1174.07,"champion":"Chennai Super Kings","top_batsman":{"name":"KS Williamson","runs":735},"top_bowler":{"name":"Andrew Tye","wickets":24}},{"season":2019,"matches":60,"runs":73490,"wickets":552,"sixes":577,"fours":5616,"avg_runs_per_match":1224.83,"champion":"Mumbai Indians","top_batsman":{"name":"DA Warner","runs":692},"top_bowler":{"name":"Imran Tahir","wickets":26}},{"season":2020,"matches":60,"runs":72064,"wickets":632,"sixes":597,"fours":5439,"avg_runs_per_match":1201.07,"champion":"Mumbai Indians","top_batsman":{"name":"KL Rahul","runs":670},"top_bowler":{"name":"Kagiso Rabada","wickets":30}}];

const BATTING_DATA = [{"batsman":"V Kohli","runs":5878,"balls":4609,"sixes":202,"fours":504,"matches":184,"dismissals":154,"average":38.17,"strike_rate":127.53,"hundreds":5,"fifties":39,"team":"Royal Challengers Bangalore"},{"batsman":"SK Raina","runs":5368,"balls":4041,"sixes":194,"fours":493,"matches":189,"dismissals":151,"average":35.55,"strike_rate":132.84,"hundreds":1,"fifties":38,"team":"Chennai Super Kings"},{"batsman":"DA Warner","runs":5254,"balls":3819,"sixes":195,"fours":510,"matches":142,"dismissals":128,"average":41.04,"strike_rate":137.58,"hundreds":4,"fifties":43,"team":"Sunrisers Hyderabad"},{"batsman":"RG Sharma","runs":5230,"balls":4088,"sixes":214,"fours":458,"matches":194,"dismissals":152,"average":34.41,"strike_rate":127.94,"hundreds":1,"fifties":39,"team":"Mumbai Indians"},{"batsman":"S Dhawan","runs":5197,"balls":4208,"sixes":109,"fours":591,"matches":175,"dismissals":148,"average":35.11,"strike_rate":123.5,"hundreds":2,"fifties":42,"team":"Delhi Capitals"},{"batsman":"AB de Villiers","runs":4849,"balls":3264,"sixes":235,"fours":390,"matches":156,"dismissals":130,"average":37.3,"strike_rate":148.56,"hundreds":3,"fifties":36,"team":"Royal Challengers Bangalore"},{"batsman":"CH Gayle","runs":4772,"balls":3342,"sixes":349,"fours":384,"matches":131,"dismissals":109,"average":43.78,"strike_rate":142.79,"hundreds":6,"fifties":28,"team":"Punjab Kings"},{"batsman":"MS Dhoni","runs":4632,"balls":3493,"sixes":216,"fours":313,"matches":182,"dismissals":88,"average":52.64,"strike_rate":132.61,"hundreds":0,"fifties":22,"team":"Chennai Super Kings"},{"batsman":"RV Uthappa","runs":4607,"balls":3658,"sixes":163,"fours":454,"matches":182,"dismissals":153,"average":30.11,"strike_rate":125.94,"hundreds":1,"fifties":32,"team":"Kolkata Knight Riders"},{"batsman":"G Gambhir","runs":4217,"balls":3524,"sixes":59,"fours":492,"matches":151,"dismissals":126,"average":33.47,"strike_rate":119.67,"hundreds":0,"fifties":35,"team":"Kolkata Knight Riders"},{"batsman":"AM Rahane","runs":3933,"balls":3323,"sixes":76,"fours":416,"matches":140,"dismissals":120,"average":32.78,"strike_rate":118.36,"hundreds":1,"fifties":31,"team":"Rajasthan Royals"},{"batsman":"SR Watson","runs":3874,"balls":2889,"sixes":190,"fours":376,"matches":141,"dismissals":133,"average":29.13,"strike_rate":134.11,"hundreds":4,"fifties":22,"team":"Chennai Super Kings"},{"batsman":"KD Karthik","runs":3823,"balls":3023,"sixes":105,"fours":377,"matches":176,"dismissals":126,"average":30.34,"strike_rate":126.46,"hundreds":0,"fifties":16,"team":"Kolkata Knight Riders"},{"batsman":"AT Rayudu","runs":3659,"balls":2968,"sixes":132,"fours":308,"matches":149,"dismissals":121,"average":30.24,"strike_rate":123.27,"hundreds":1,"fifties":22,"team":"Chennai Super Kings"},{"batsman":"MK Pandey","runs":3268,"balls":2772,"sixes":93,"fours":288,"matches":134,"dismissals":110,"average":29.71,"strike_rate":117.89,"hundreds":1,"fifties":23,"team":"Kolkata Knight Riders"}];

const BOWLING_DATA = [{"bowler":"SL Malinga","runs_conceded":3193,"balls":2974,"wickets":188,"matches":122,"economy":6.44,"average":16.98,"strike_rate":15.82,"five_wickets":2,"best_figures":"5/12","team":"Mumbai Indians"},{"bowler":"DJ Bravo","runs_conceded":3869,"balls":2846,"wickets":175,"matches":137,"economy":8.16,"average":22.11,"strike_rate":16.26,"five_wickets":1,"best_figures":"4/22","team":"Chennai Super Kings"},{"bowler":"A Mishra","runs_conceded":3913,"balls":3233,"wickets":169,"matches":150,"economy":7.26,"average":23.15,"strike_rate":19.13,"five_wickets":0,"best_figures":"4/10","team":"Delhi Capitals"},{"bowler":"PP Chawla","runs_conceded":4330,"balls":3285,"wickets":164,"matches":163,"economy":7.91,"average":26.4,"strike_rate":20.03,"five_wickets":0,"best_figures":"4/17","team":"Kolkata Knight Riders"},{"bowler":"Harbhajan Singh","runs_conceded":4038,"balls":3451,"wickets":161,"matches":157,"economy":7.02,"average":25.08,"strike_rate":21.43,"five_wickets":0,"best_figures":"4/12","team":"Mumbai Indians"},{"bowler":"R Ashwin","runs_conceded":3756,"balls":3327,"wickets":153,"matches":151,"economy":6.77,"average":24.55,"strike_rate":21.75,"five_wickets":0,"best_figures":"4/11","team":"Punjab Kings"},{"bowler":"B Kumar","runs_conceded":3333,"balls":2795,"wickets":146,"matches":121,"economy":7.15,"average":22.83,"strike_rate":19.14,"five_wickets":1,"best_figures":"5/19","team":"Sunrisers Hyderabad"},{"bowler":"SP Narine","runs_conceded":3208,"balls":2824,"wickets":143,"matches":119,"economy":6.82,"average":22.43,"strike_rate":19.75,"five_wickets":1,"best_figures":"5/19","team":"Kolkata Knight Riders"},{"bowler":"UT Yadav","runs_conceded":3672,"balls":2642,"wickets":137,"matches":120,"economy":8.34,"average":26.8,"strike_rate":19.28,"five_wickets":0,"best_figures":"4/23","team":"Kolkata Knight Riders"},{"bowler":"R Vinay Kumar","runs_conceded":3021,"balls":2179,"wickets":127,"matches":104,"economy":8.32,"average":23.79,"strike_rate":17.16,"five_wickets":1,"best_figures":"5/14","team":"Royal Challengers Bangalore"},{"bowler":"YS Chahal","runs_conceded":3118,"balls":2188,"wickets":124,"matches":98,"economy":8.55,"average":25.15,"strike_rate":17.65,"five_wickets":0,"best_figures":"4/25","team":"Royal Challengers Bangalore"},{"bowler":"RA Jadeja","runs_conceded":3513,"balls":2754,"wickets":122,"matches":155,"economy":7.66,"average":28.8,"strike_rate":22.57,"five_wickets":0,"best_figures":"4/14","team":"Chennai Super Kings"},{"bowler":"A Nehra","runs_conceded":2536,"balls":1974,"wickets":121,"matches":88,"economy":7.71,"average":20.96,"strike_rate":16.31,"five_wickets":0,"best_figures":"4/11","team":"Sunrisers Hyderabad"},{"bowler":"JJ Bumrah","runs_conceded":2649,"balls":2159,"wickets":119,"matches":92,"economy":7.36,"average":22.26,"strike_rate":18.14,"five_wickets":0,"best_figures":"3/6","team":"Mumbai Indians"},{"bowler":"Z Khan","runs_conceded":2860,"balls":2278,"wickets":119,"matches":99,"economy":7.54,"average":24.03,"strike_rate":19.15,"five_wickets":0,"best_figures":"4/13","team":"Delhi Capitals"}];

const PREDICTIONS = [{"season":2025,"team":"Mumbai Indians","wins":9.2,"total_matches":15.6,"win_pct":0.582,"champion_probability":15.5},{"season":2025,"team":"Chennai Super Kings","wins":9.6,"total_matches":16.2,"win_pct":0.593,"champion_probability":19.1},{"season":2025,"team":"Royal Challengers Bangalore","wins":7.0,"total_matches":15.0,"win_pct":0.459,"champion_probability":2.0},{"season":2025,"team":"Kolkata Knight Riders","wins":7.6,"total_matches":14.8,"win_pct":0.509,"champion_probability":4.3},{"season":2025,"team":"Delhi Capitals","wins":9.5,"total_matches":16.5,"win_pct":0.577,"champion_probability":15.8},{"season":2025,"team":"Rajasthan Royals","wins":7.4,"total_matches":14.6,"win_pct":0.497,"champion_probability":3.5},{"season":2025,"team":"Punjab Kings","wins":7.5,"total_matches":15.1,"win_pct":0.490,"champion_probability":3.3},{"season":2025,"team":"Sunrisers Hyderabad","wins":8.2,"total_matches":15.5,"win_pct":0.528,"champion_probability":6.4},{"season":2025,"team":"Gujarat Titans","wins":7.5,"total_matches":15.1,"win_pct":0.490,"champion_probability":3.3},{"season":2025,"team":"Lucknow Super Giants","wins":7.5,"total_matches":15.1,"win_pct":0.490,"champion_probability":3.3}];

const H2H_DATA = {"Mumbai Indians_vs_Chennai Super Kings":{"team1":"Mumbai Indians","team2":"Chennai Super Kings","total_matches":30,"team1_wins":18,"team2_wins":12},"Mumbai Indians_vs_Royal Challengers Bangalore":{"team1":"Mumbai Indians","team2":"Royal Challengers Bangalore","total_matches":28,"team1_wins":17,"team2_wins":10},"Mumbai Indians_vs_Kolkata Knight Riders":{"team1":"Mumbai Indians","team2":"Kolkata Knight Riders","total_matches":28,"team1_wins":17,"team2_wins":11},"Mumbai Indians_vs_Delhi Capitals":{"team1":"Mumbai Indians","team2":"Delhi Capitals","total_matches":28,"team1_wins":18,"team2_wins":10},"Mumbai Indians_vs_Rajasthan Royals":{"team1":"Mumbai Indians","team2":"Rajasthan Royals","total_matches":22,"team1_wins":16,"team2_wins":6},"Mumbai Indians_vs_Punjab Kings":{"team1":"Mumbai Indians","team2":"Punjab Kings","total_matches":28,"team1_wins":17,"team2_wins":11},"Mumbai Indians_vs_Sunrisers Hyderabad":{"team1":"Mumbai Indians","team2":"Sunrisers Hyderabad","total_matches":18,"team1_wins":9,"team2_wins":8},"Chennai Super Kings_vs_Royal Challengers Bangalore":{"team1":"Chennai Super Kings","team2":"Royal Challengers Bangalore","total_matches":24,"team1_wins":15,"team2_wins":9},"Chennai Super Kings_vs_Kolkata Knight Riders":{"team1":"Chennai Super Kings","team2":"Kolkata Knight Riders","total_matches":24,"team1_wins":14,"team2_wins":10},"Chennai Super Kings_vs_Delhi Capitals":{"team1":"Chennai Super Kings","team2":"Delhi Capitals","total_matches":22,"team1_wins":14,"team2_wins":8},"Chennai Super Kings_vs_Rajasthan Royals":{"team1":"Chennai Super Kings","team2":"Rajasthan Royals","total_matches":18,"team1_wins":12,"team2_wins":6},"Chennai Super Kings_vs_Sunrisers Hyderabad":{"team1":"Chennai Super Kings","team2":"Sunrisers Hyderabad","total_matches":16,"team1_wins":9,"team2_wins":7},"Royal Challengers Bangalore_vs_Kolkata Knight Riders":{"team1":"Royal Challengers Bangalore","team2":"Kolkata Knight Riders","total_matches":24,"team1_wins":11,"team2_wins":13},"Royal Challengers Bangalore_vs_Delhi Capitals":{"team1":"Royal Challengers Bangalore","team2":"Delhi Capitals","total_matches":22,"team1_wins":11,"team2_wins":10},"Kolkata Knight Riders_vs_Sunrisers Hyderabad":{"team1":"Kolkata Knight Riders","team2":"Sunrisers Hyderabad","total_matches":16,"team1_wins":9,"team2_wins":6}};

const TEAM_COLORS = {
  "Mumbai Indians": { primary: "#004BA0", secondary: "#0067CF", accent: "#00A3E0", text: "#C8B560" },
  "Chennai Super Kings": { primary: "#F7B731", secondary: "#E6A020", accent: "#FCD116", text: "#005DA0" },
  "Royal Challengers Bangalore": { primary: "#C70000", secondary: "#A00000", accent: "#FF2200", text: "#FFD700" },
  "Kolkata Knight Riders": { primary: "#3A225D", secondary: "#552583", accent: "#7B2D8B", text: "#F5C518" },
  "Rajasthan Royals": { primary: "#E91E8C", secondary: "#C41870", accent: "#FF45A8", text: "#0080FF" },
  "Delhi Capitals": { primary: "#004C93", secondary: "#C01C2B", accent: "#1A6DC0", text: "#FF4444" },
  "Punjab Kings": { primary: "#AA4545", secondary: "#C41230", accent: "#DD2233", text: "#FFD700" },
  "Sunrisers Hyderabad": { primary: "#F26522", secondary: "#D84F10", accent: "#FF8040", text: "#000000" },
  "Gujarat Titans": { primary: "#1C2B5A", secondary: "#334480", accent: "#4E60A8", text: "#7DB7E5" },
  "Lucknow Super Giants": { primary: "#A72056", secondary: "#841A44", accent: "#C83068", text: "#00BFFF" },
};

const TEAM_LOGOS = {
  "Mumbai Indians": "", "Chennai Super Kings": "", "Royal Challengers Bangalore": "",
  "Kolkata Knight Riders": "", "Rajasthan Royals": "", "Delhi Capitals": "",
  "Punjab Kings": "", "Sunrisers Hyderabad": "", "Gujarat Titans": "", "Lucknow Super Giants": "",
};

const CHAMPIONS_HISTORY = [
  {year:2008,team:"Rajasthan Royals"},{year:2009,team:"Deccan Chargers"},{year:2010,team:"Chennai Super Kings"},
  {year:2011,team:"Chennai Super Kings"},{year:2012,team:"Kolkata Knight Riders"},{year:2013,team:"Mumbai Indians"},
  {year:2014,team:"Kolkata Knight Riders"},{year:2015,team:"Mumbai Indians"},{year:2016,team:"Sunrisers Hyderabad"},
  {year:2017,team:"Mumbai Indians"},{year:2018,team:"Chennai Super Kings"},{year:2019,team:"Mumbai Indians"},
  {year:2020,team:"Mumbai Indians"},
];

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
    { label: "Matches Analyzed", value: 816, suffix: "" },
    { label: "Data Points", value: 193468, suffix: "" },
    { label: "Seasons Covered", value: 13, suffix: "" },
    { label: "Predictions", value: 99.2, suffix: "%" },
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
          IPL 2008 — 2020  ·  816 Matches  ·  AI Predictions
        </div>
        <h1 style={{ fontSize:"clamp(32px,6vw,72px)",fontWeight:900,letterSpacing:-2,lineHeight:1.1,marginBottom:24,color:"transparent",margin:"0 0 24px" }}>
          {headline.split("").map((ch, i) => (
            <span key={i} style={{ display:"inline-block",opacity:mounted?1:0,transform:mounted?"translateY(0)":"translateY(20px)",transition:`all 0.4s ease ${i*0.06}s`,background:"linear-gradient(135deg, #fff 0%, #93c5fd 50%, #c4b5fd 100%)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",whiteSpace:ch===" "?"pre":"normal" }}>{ch}</span>
          ))}
        </h1>
        <p style={{ opacity: mounted?1:0, transform: mounted?"translateY(0)":"translateY(20px)", transition:"all 0.8s ease 1.5s", fontSize:18,color:"rgba(255,255,255,0.55)",maxWidth:520,margin:"24px auto 48px",lineHeight:1.7 }}>
          Real IPL intelligence — 816 matches, 193K+ data points, AI-powered predictions for every team and matchup.
        </p>
        <div style={{ display:"flex",gap:16,justifyContent:"center",flexWrap:"wrap",opacity: mounted?1:0, transform: mounted?"translateY(0)":"translateY(20px)", transition:"all 0.8s ease 2s" }}>
          <button onClick={() => setPage("Predict")} style={{ padding:"14px 32px",borderRadius:12,border:"none",cursor:"pointer",fontWeight:700,fontSize:15,background:"linear-gradient(135deg, #6366f1, #8b5cf6)",color:"#fff",boxShadow:"0 0 30px rgba(99,102,241,0.4)",transition:"all 0.2s" }}
            onMouseEnter={e => e.target.style.transform="scale(1.05)"} onMouseLeave={e => e.target.style.transform="scale(1)"}>
            AI Predict Now →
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
        {value === 99.2 ? (started ? "99.2" : "0") : count.toLocaleString()}{suffix}
      </div>
      <div style={{ fontSize:11,color:"rgba(255,255,255,0.4)",marginTop:4,letterSpacing:1,textTransform:"uppercase" }}>{label}</div>
    </div>
  );
}

// 
// DASHBOARD PAGE
// 
function Dashboard() {
  const [ref, vis] = useIntersection(0.1);
  return (
    <div style={{ minHeight:"100vh",background:"#020408",paddingTop:80,color:"#fff",fontFamily:"'Inter',sans-serif" }}>
      <Hero setPage={() => {}} />
      <div ref={ref} style={{ padding:"80px 24px",maxWidth:1200,margin:"0 auto" }}>
        {/* Season stats */}
        <SectionHeader title="Season Overview" sub="IPL 2008–2020 complete data" visible={vis} />
        <SeasonChart visible={vis} />
        <div style={{ height:60 }} />
        <SectionHeader title="All-Time Champions" sub="Trophy winners across 13 seasons" visible={vis} />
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
    stat: "51.5%",
    title: "Toss Advantage is Marginal",
    body: "Winning the toss translates to a match win only 51.5% of the time — barely better than a coin flip. Cricket skill dominates luck.",
    accent: "#6366f1",
    accentDim: "rgba(99,102,241,0.12)",
    accentBorder: "rgba(99,102,241,0.25)",
    icon: "T",
  },
  {
    id: 1,
    label: "Death Overs",
    stat: "+84%",
    title: "Death Overs: The Decider",
    body: "Run rates spike in overs 18–19, averaging 10.5+ per over — 84% higher than the powerplay average of 5.7 runs per over.",
    accent: "#f59e0b",
    accentDim: "rgba(245,158,11,0.12)",
    accentBorder: "rgba(245,158,11,0.25)",
    icon: "D",
  },
  {
    id: 2,
    label: "Mumbai Dynasty",
    stat: "120W",
    title: "Mumbai's Unmatched Dynasty",
    body: "Mumbai Indians have won 120 league matches — nearly 15% more than 2nd-placed CSK (106) — with 5 IPL titles.",
    accent: "#004BA0",
    accentDim: "rgba(0,75,160,0.18)",
    accentBorder: "rgba(0,163,224,0.3)",
    icon: "M",
  },
  {
    id: 3,
    label: "Field First",
    stat: "61%",
    title: "Captains Choose the Field",
    body: "61% of toss winners elect to field first — reflecting T20's dominant 'chase is king' philosophy in modern cricket strategy.",
    accent: "#10b981",
    accentDim: "rgba(16,185,129,0.12)",
    accentBorder: "rgba(16,185,129,0.25)",
    icon: "C",
  },
  {
    id: 4,
    label: "Eden Gardens",
    stat: "#1 Venue",
    title: "Eden Gardens: The Fortress",
    body: "With 77 matches hosted, Eden Gardens is the most-used IPL venue, ahead of Feroz Shah Kotla (74) and Wankhede (73).",
    accent: "#8b5cf6",
    accentDim: "rgba(139,92,246,0.12)",
    accentBorder: "rgba(139,92,246,0.25)",
    icon: "V",
  },
  {
    id: 5,
    label: "Kohli Dominance",
    stat: "5,878",
    title: "Kohli Dominates All Lists",
    body: "Virat Kohli leads all-time IPL run charts with 5,878 runs, is in the top-5 for Player of Match awards, and has the most consistent season-on-season output.",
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
          <div style={{ fontSize:12,color:"rgba(255,255,255,0.3)" }}>Key analytical findings from 193,468 deliveries and 816 matches</div>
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
                  <div> {s.champion.split(' ').slice(-1)}</div>
                </div>}
              </div>
              <div style={{ fontSize:10,color:"rgba(255,255,255,0.4)",transform:"rotate(-45deg)",transformOrigin:"center",marginTop:4 }}>{s.season}</div>
            </div>
          );
        })}
      </div>
      <div style={{ display:"flex",gap:24,marginTop:16,borderTop:"1px solid rgba(255,255,255,0.06)",paddingTop:16,flexWrap:"wrap" }}>
        {[["Total Runs", SEASON_STATS.reduce((a,s)=>a+s.runs,0).toLocaleString()], ["Total Sixes", SEASON_STATS.reduce((a,s)=>a+s.sixes,0).toLocaleString()], ["Total Wickets", SEASON_STATS.reduce((a,s)=>a+s.wickets,0).toLocaleString()], ["Avg Runs/Match", Math.round(SEASON_STATS.reduce((a,s)=>a+s.avg_runs_per_match,0)/SEASON_STATS.length)]].map(([l,v]) => (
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
        const colors = TEAM_COLORS[c.team] || { primary:"#333",accent:"#666" };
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
  const teams = Object.values(TEAM_STATS);
  return (
    <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:16 }}>
      <div style={{ background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:16,padding:24,opacity:visible?1:0,transition:"all 0.7s ease" }}>
        <div style={{ fontSize:13,color:"rgba(255,255,255,0.5)",marginBottom:16 }}>Toss Win → Match Win Rate by Team</div>
        {teams.sort((a,b) => b.win_percentage - a.win_percentage).map((t,i) => {
          const colors = TEAM_COLORS[t.name] || { accent:"#6366f1" };
          return (
            <div key={t.name} style={{ marginBottom:12 }}>
              <div style={{ display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:4 }}>
                <span style={{ color:"rgba(255,255,255,0.7)" }}>{t.name.split(' ').slice(-2).join(' ')}</span>
                <span style={{ color:colors.accent,fontWeight:700 }}>{t.win_percentage}%</span>
              </div>
              <div style={{ height:6,background:"rgba(255,255,255,0.06)",borderRadius:3,overflow:"hidden" }}>
                <div style={{ height:"100%",width: visible ? `${t.win_percentage}%` : "0%",background:`linear-gradient(90deg, ${colors.primary||"#6366f1"}, ${colors.accent||"#8b5cf6"})`,borderRadius:3,transition:`width ${0.8+i*0.1}s ease ${i*0.05}s` }} />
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
          const colors = TEAM_COLORS[t.name] || {};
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
  const activeTeams = teams.filter(t => TEAM_COLORS[t.name]);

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
  const colors = TEAM_COLORS[team.name] || { primary:"#333",secondary:"#444",accent:"#666" };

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
  const colors = TEAM_COLORS[team.name] || { primary:"#6366f1",accent:"#818cf8" };
  const seasonData = Object.entries(team.season_wins).map(([y,w]) => ({ year:y, wins:w }));
  const maxW = Math.max(...seasonData.map(s => s.wins));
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
  const c1 = TEAM_COLORS[t1] || { primary:"#6366f1",accent:"#818cf8" };
  const c2 = TEAM_COLORS[t2] || { primary:"#ef4444",accent:"#f87171" };

  return (
    <div style={{ background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:20,padding:32 }}>
      <div style={{ display:"flex",gap:16,justifyContent:"center",marginBottom:32,flexWrap:"wrap" }}>
        <select value={t1} onChange={e => setT1(e.target.value)} style={{ background:"rgba(255,255,255,0.08)",border:"1px solid rgba(255,255,255,0.15)",borderRadius:8,color:"#fff",padding:"10px 16px",fontSize:13,cursor:"pointer" }}>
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
  const [compare1, setCompare1] = useState("V Kohli");
  const [compare2, setCompare2] = useState("CH Gayle");
  const [ref, vis] = useIntersection(0.05);

  const batNames = BATTING_DATA.slice(0,30).map(b => b.batsman);
  const bowlNames = BOWLING_DATA.slice(0,30).map(b => b.bowler);

  return (
    <div ref={ref} style={{ minHeight:"100vh",background:"#020408",paddingTop:100,color:"#fff",fontFamily:"'Inter',sans-serif" }}>
      <div style={{ padding:"0 24px",maxWidth:1200,margin:"0 auto" }}>
        <SectionHeader title="Player Analytics" sub="Career IPL statistics 2008–2020" visible={vis} />
        <div style={{ display:"flex",gap:4,marginBottom:32 }}>
          {["batting","bowling","compare"].map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ padding:"10px 24px",borderRadius:8,border:"none",cursor:"pointer",fontWeight:600,fontSize:13,background: tab===t ? "rgba(99,102,241,0.3)" : "rgba(255,255,255,0.05)",color: tab===t ? "#a5b4fc" : "rgba(255,255,255,0.5)",transition:"all 0.2s",textTransform:"capitalize" }}>{t}</button>
          ))}
        </div>
        {tab === "batting" && <BattingLeaderboard vis={vis} />}
        {tab === "bowling" && <BowlingLeaderboard vis={vis} />}
        {tab === "compare" && <PlayerCompare batNames={batNames} bowlNames={bowlNames} c1={compare1} c2={compare2} setC1={setCompare1} setC2={setCompare2} />}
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
          const colors = TEAM_COLORS[p.team] || { primary:"#6366f1",accent:"#818cf8" };
          return (
            <div key={p.batsman} onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)}
              style={{ background: hov===i ? `linear-gradient(135deg,${colors.primary}22,rgba(255,255,255,0.03))` : "rgba(255,255,255,0.03)",border:`1px solid ${hov===i ? colors.primary+"55" : "rgba(255,255,255,0.07)"}`,borderRadius:14,padding:20,opacity:vis?1:0,transform:vis?(hov===i?"translateY(-4px)":"translateY(0)"):"translateY(30px)",transition:`opacity 0.5s ease ${i*0.04}s, transform 0.2s, border-color 0.2s, box-shadow 0.2s`,boxShadow:hov===i?`0 12px 30px ${colors.primary}33`:"none",cursor:"default" }}>
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12 }}>
                <div>
                  <div style={{ fontWeight:800,fontSize:15,color:"#fff" }}>{p.batsman}</div>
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
                    <div style={{ fontSize:13,fontWeight:700,color:hov===i?colors.accent:"rgba(255,255,255,0.85)",transition:"color 0.2s" }}>{v}</div>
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
        const colors = TEAM_COLORS[p.team] || { primary:"#6366f1",accent:"#818cf8" };
        return (
          <div key={p.bowler} onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)}
            style={{ background: hov===i ? `linear-gradient(135deg,${colors.primary}22,rgba(255,255,255,0.03))` : "rgba(255,255,255,0.03)",border:`1px solid ${hov===i ? colors.primary+"55" : "rgba(255,255,255,0.07)"}`,borderRadius:14,padding:20,opacity:vis?1:0,transform:vis?(hov===i?"translateY(-4px)":"translateY(0)"):"translateY(30px)",transition:`opacity 0.5s ease ${i*0.04}s, transform 0.2s, border-color 0.2s, box-shadow 0.2s`,boxShadow:hov===i?`0 12px 30px ${colors.primary}33`:"none",cursor:"default" }}>
            <div style={{ display:"flex",justifyContent:"space-between",marginBottom:12 }}>
              <div>
                <div style={{ fontWeight:800,fontSize:15,color:"#fff" }}>{p.bowler}</div>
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

function PlayerCompare({ batNames, bowlNames, c1, c2, setC1, setC2 }) {
  const p1 = BATTING_DATA.find(b => b.batsman === c1) || BATTING_DATA[0];
  const p2 = BATTING_DATA.find(b => b.batsman === c2) || BATTING_DATA[1];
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
  const c1col = TEAM_COLORS[p1.team] || { primary:"#3b82f6",accent:"#60a5fa" };
  const c2col = TEAM_COLORS[p2.team] || { primary:"#ef4444",accent:"#f87171" };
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
          <div style={{ fontSize:20,fontWeight:900,color:c1col.accent }}>{p1.batsman}</div>
          <div style={{ fontSize:12,color:"rgba(255,255,255,0.4)",marginTop:4 }}>{p1.team?.split(' ').slice(-2).join(' ')}</div>
          <div style={{ fontSize:36,fontWeight:900,color:"#fff",marginTop:8 }}>{p1.runs.toLocaleString()}</div>
          <div style={{ fontSize:11,color:"rgba(255,255,255,0.4)" }}>Career Runs</div>
        </div>
        <div style={{ fontSize:28,fontWeight:900,color:"rgba(255,255,255,0.2)",textAlign:"center" }}></div>
        <div style={{ background:`linear-gradient(135deg,${c2col.primary}22,transparent)`,border:`1px solid ${c2col.primary}33`,borderRadius:12,padding:20,textAlign:"center" }}>
          <div style={{ fontSize:20,fontWeight:900,color:c2col.accent }}>{p2.batsman}</div>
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
  const [b1, setB1] = useState("SL Malinga");
  const [b2, setB2] = useState("DJ Bravo");
  const p1 = BOWLING_DATA.find(b => b.bowler === b1) || BOWLING_DATA[0];
  const p2 = BOWLING_DATA.find(b => b.bowler === b2) || BOWLING_DATA[1];
  const names = BOWLING_DATA.slice(0,25).map(b => b.bowler);
  const c1col = TEAM_COLORS[p1.team] || { primary:"#3b82f6",accent:"#60a5fa" };
  const c2col = TEAM_COLORS[p2.team] || { primary:"#a855f7",accent:"#c084fc" };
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
          <div style={{ fontSize:15,fontWeight:800,color:c1col.accent }}>{p1.bowler}</div>
          <div style={{ fontSize:11,color:"rgba(255,255,255,0.4)",marginTop:2 }}>{p1.team?.split(' ').slice(-2).join(' ')}</div>
          <div style={{ fontSize:28,fontWeight:900,color:"#fff",marginTop:6 }}>{p1.wickets}</div>
          <div style={{ fontSize:10,color:"rgba(255,255,255,0.4)" }}>Best: {p1.best_figures}</div>
        </div>
        <div style={{ fontSize:20,color:"rgba(255,255,255,0.2)",textAlign:"center" }}></div>
        <div style={{ background:`linear-gradient(135deg,${c2col.primary}22,transparent)`,border:`1px solid ${c2col.primary}33`,borderRadius:10,padding:16,textAlign:"center" }}>
          <div style={{ fontSize:15,fontWeight:800,color:c2col.accent }}>{p2.bowler}</div>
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
const KNOWN_CHAMPIONS = {
  2008:"Rajasthan Royals",2009:"Deccan Chargers",2010:"Chennai Super Kings",
  2011:"Chennai Super Kings",2012:"Kolkata Knight Riders",2013:"Mumbai Indians",
  2014:"Kolkata Knight Riders",2015:"Mumbai Indians",2016:"Sunrisers Hyderabad",
  2017:"Mumbai Indians",2018:"Chennai Super Kings",2019:"Mumbai Indians",2020:"Mumbai Indians",
};

function ChampionPredictorPanel({ vis }) {
  const [yearInput, setYearInput] = useState("2025");
  const [yearError, setYearError] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [phase, setPhase] = useState(0);
  const [result, setResult] = useState(null);
  const inputRef = useRef(null);

  const parsedYear = parseInt(yearInput, 10);
  const isHistoric = !isNaN(parsedYear) && parsedYear >= 2008 && parsedYear <= 2020;
  const isFuture = !isNaN(parsedYear) && parsedYear > 2020;
  const isValid = !isNaN(parsedYear) && parsedYear >= 2008 && parsedYear <= 2040 && yearInput.length === 4;

  const validate = (val) => {
    const y = parseInt(val, 10);
    if (!val || val.length < 4) { setYearError("Enter a 4-digit year"); return false; }
    if (isNaN(y)) { setYearError("Must be a number"); return false; }
    if (y < 2008) { setYearError("IPL started in 2008"); return false; }
    if (y > 2040) { setYearError("Too far into the future"); return false; }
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

    const yr = parseInt(yearInput, 10);
    const yearsAfter = Math.max(0, yr - 2020);
    const champHistory = Object.entries(KNOWN_CHAMPIONS).map(([y,t]) => `${y}: ${t}`).join(", ");
    const historicNote = isHistoric
      ? `This is a HISTORICAL season. The actual champion was ${KNOWN_CHAMPIONS[yr]}. You MUST set that team as champion.`
      : `This is a FUTURE projection (${yearsAfter} year${yearsAfter!==1?"s":""} beyond our 2020 training cutoff). Reason about long-term dynasty strength and uncertainty.`;

    const preds = PREDICTIONS.map(p => {
      const drift = (Math.sin(yr * 1.3 + p.champion_probability) * yearsAfter * 1.2);
      return `${p.team}: ${Math.max(1, Math.min(38, p.champion_probability + drift)).toFixed(1)}%`;
    }).join("\n");

    const prompt = `You are an IPL cricket analytics AI predicting the ${yr} IPL champion.

${historicNote}

Historical champions (2008–2020): ${champHistory}
Title tallies: Mumbai Indians 5, Chennai Super Kings 3, Kolkata Knight Riders 2, Sunrisers Hyderabad 1, Rajasthan Royals 1.

Model base probabilities for ${yr}:
${preds}

Rules:
- Historical year (2008-2020): champion field MUST match actual winner above. Probabilities for others can reflect that season's competitive landscape.
- Future year: extrapolate from dynasty strength + uncertainty. The further from 2020, the more spread-out probabilities should be.
- top_teams must include all 10 teams. Probabilities should roughly sum to 100.
- reasoning must be 2-3 sentences specific to ${yr}.
- confidence: "Confirmed" for historical, "High"/"Medium"/"Low" for future based on year distance.

Respond ONLY with valid JSON, no markdown:
{"champion":"team","probability":33.0,"runner_up":"team","runner_up_prob":20.0,"dark_horse":"team","dark_horse_prob":11.0,"confidence":"High","reasoning":"specific ${yr} context here","top_teams":[{"team":"t","prob":33},{"team":"t","prob":20},{"team":"t","prob":14},{"team":"t","prob":11},{"team":"t","prob":8},{"team":"t","prob":6},{"team":"t","prob":4},{"team":"t","prob":2},{"team":"t","prob":1},{"team":"t","prob":1}]}`;

    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ model:"claude-sonnet-4-20250514", max_tokens:1200, messages:[{role:"user",content:prompt}] })
      });
      const data = await response.json();
      const text = data.content?.[0]?.text || "";
      const parsed = JSON.parse(text.replace(/```json|```/g,"").trim());
      await new Promise(r => setTimeout(r, 400));
      setPhase(4); setResult(parsed);
    } catch {
      const top = [...PREDICTIONS].sort((a,b) => b.champion_probability - a.champion_probability);
      const champion = KNOWN_CHAMPIONS[yr] || top[0].team;
      setPhase(4);
      setResult({
        champion, probability: isHistoric ? 100 : top[0].champion_probability,
        runner_up: top[1].team, runner_up_prob: top[1].champion_probability,
        dark_horse: top[4].team, dark_horse_prob: top[4].champion_probability,
        confidence: isHistoric ? "Confirmed" : "Medium",
        reasoning: isHistoric
          ? `${champion} won the ${yr} IPL season based on confirmed historical data.`
          : `Based on 2008–2020 win-rate models, ${champion} are the strongest projected contenders for ${yr}.`,
        top_teams: top.map(t => ({team:t.team, prob:t.champion_probability})),
      });
    }
    setLoading(false);
  };

  const borderColor = yearError ? "rgba(239,68,68,0.6)" : isFocused ? "rgba(251,191,36,0.7)" : "rgba(255,255,255,0.1)";
  const hintColor = yearError ? "rgba(239,68,68,0.8)" : isHistoric ? "rgba(74,222,128,0.8)" : isFuture ? "rgba(251,191,36,0.7)" : "rgba(255,255,255,0.3)";
  const hintText = yearError || (yearInput.length < 4 ? "Type any year from 2008 to 2040" : isHistoric ? "Historical season — actual result on record" : isFuture ? `Future projection — AI will extrapolate ${Math.max(0,parsedYear-2020)} year${parsedYear-2020!==1?"s":""} forward` : "");

  return (
    <div style={{ background:"rgba(255,255,255,0.02)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:20,padding:28,opacity:vis?1:0,transform:vis?"translateY(0)":"translateY(30px)",transition:"all 0.6s ease 0.15s" }}>
      <div style={{ fontSize:11,letterSpacing:3,color:"rgba(251,191,36,0.8)",textTransform:"uppercase",fontWeight:600,marginBottom:8 }}>Champion Predictor</div>
      <h3 style={{ fontSize:20,fontWeight:800,color:"#fff",margin:"0 0 24px" }}>Who Lifts the Trophy?</h3>

      {/* Free-type year input */}
      <div style={{ marginBottom:20 }}>
        <div style={{ fontSize:11,color:"rgba(255,255,255,0.4)",marginBottom:8,letterSpacing:1 }}>Type any IPL season year (2008 – 2040)</div>
        <div style={{ position:"relative" }}>
          <input
            ref={inputRef}
            type="text"
            inputMode="numeric"
            placeholder="2025"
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
        <div style={{ fontSize:11,color:"rgba(255,255,255,0.3)",marginBottom:10,letterSpacing:1 }}>Base Model Probabilities</div>
        {PREDICTIONS.slice(0,6).map((p,i) => {
          const colors = TEAM_COLORS[p.team] || { accent:"#6366f1",primary:"#4f46e5" };
          const yr2 = parseInt(yearInput,10);
          const drift = isNaN(yr2) ? 0 : Math.sin(yr2*0.9+i*1.1)*Math.min(3,Math.abs(yr2-2020)*0.25);
          const dp = Math.max(1,Math.min(35,p.champion_probability+drift)).toFixed(1);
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
        {loading ? <PredictingAnimation phase={phase} color="#f59e0b" /> : !isValid ? (yearInput.length < 4 ? "Enter a year above" : yearError || "Invalid year") : `Predict ${yearInput} Champion`}
      </button>

      {result && <ChampResult result={result} year={yearInput} isHistoric={isHistoric} />}
    </div>
  );
}

// 
// PREDICT PAGE  
// 
const VENUES_LIST = ["Wankhede Stadium","M Chinnaswamy Stadium","Eden Gardens","MA Chidambaram Stadium, Chepauk","Feroz Shah Kotla","Rajiv Gandhi International Stadium, Uppal","Sawai Mansingh Stadium","Punjab Cricket Association Stadium, Mohali","Dubai International Cricket Stadium","Narendra Modi Stadium"];
const TEAMS_LIST = ["Mumbai Indians","Chennai Super Kings","Royal Challengers Bangalore","Kolkata Knight Riders","Rajasthan Royals","Delhi Capitals","Punjab Kings","Sunrisers Hyderabad","Gujarat Titans","Lucknow Super Giants"];

function PredictPage() {
  const [ref, vis] = useIntersection(0.05);
  const [matchForm, setMatchForm] = useState({ team1:"Mumbai Indians",team2:"Chennai Super Kings",venue:VENUES_LIST[0],toss_winner:"Mumbai Indians",toss_decision:"field" });
  const [matchResult, setMatchResult] = useState(null);
  const [matchLoading, setMatchLoading] = useState(false);
  const [matchPhase, setMatchPhase] = useState(0);

  const runMatchPredict = async () => {
    if (matchLoading) return;
    setMatchResult(null);
    setMatchLoading(true);
    setMatchPhase(1);
    await new Promise(r => setTimeout(r, 800));
    setMatchPhase(2);
    await new Promise(r => setTimeout(r, 800));
    setMatchPhase(3);

    // Call Anthropic API for prediction
    try {
      const t1Stats = TEAM_STATS[matchForm.team1];
      const t2Stats = TEAM_STATS[matchForm.team2];
      const h2hKey1 = `${matchForm.team1}_vs_${matchForm.team2}`;
      const h2hKey2 = `${matchForm.team2}_vs_${matchForm.team1}`;
      const h2h = H2H_DATA[h2hKey1] || H2H_DATA[h2hKey2];
      const t1H2HWins = h2h ? (H2H_DATA[h2hKey1] ? h2h.team1_wins : h2h.team2_wins) : 0;
      const t2H2HWins = h2h ? (H2H_DATA[h2hKey1] ? h2h.team2_wins : h2h.team1_wins) : 0;

      const prompt = `You are an IPL cricket analytics AI. Based on the following real statistics, predict the match winner with probability.

Match: ${matchForm.team1} vs ${matchForm.team2}
Venue: ${matchForm.venue}
Toss: ${matchForm.toss_winner} won and chose to ${matchForm.toss_decision}

Historical data:
- ${matchForm.team1}: ${t1Stats?.wins||0} wins from ${t1Stats?.total_matches||0} matches (${t1Stats?.win_percentage||0}% win rate), bat-first wins: ${t1Stats?.bat_first_wins||0}, field-first wins: ${t1Stats?.field_first_wins||0}
- ${matchForm.team2}: ${t2Stats?.wins||0} wins from ${t2Stats?.total_matches||0} matches (${t2Stats?.win_percentage||0}% win rate), bat-first wins: ${t2Stats?.bat_first_wins||0}, field-first wins: ${t2Stats?.field_first_wins||0}
- Head-to-head: ${matchForm.team1} won ${t1H2HWins}, ${matchForm.team2} won ${t2H2HWins} (out of ${h2h?.total_matches||0} matches)
- Toss factor: teams that win toss win ~51% of IPL matches

Respond ONLY with JSON, no markdown, no extra text:
{"winner": "team name", "winner_prob": 65, "loser_prob": 35, "key_factors": ["factor1","factor2","factor3"], "confidence": "High"}`;

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 1000, messages: [{ role: "user", content: prompt }] })
      });
      const data = await response.json();
      const text = data.content?.[0]?.text || "";
      const clean = text.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      await new Promise(r => setTimeout(r, 600));
      setMatchPhase(4);
      setMatchResult(parsed);
    } catch (err) {
      // Fallback prediction based on win rates
      const t1 = TEAM_STATS[matchForm.team1];
      const t2 = TEAM_STATS[matchForm.team2];
      const t1rate = t1?.win_percentage || 50;
      const t2rate = t2?.win_percentage || 50;
      const total = t1rate + t2rate;
      const t1prob = Math.round((t1rate / total) * 100);
      const winner = t1prob >= 50 ? matchForm.team1 : matchForm.team2;
      setMatchPhase(4);
      setMatchResult({ winner, winner_prob: Math.max(t1prob, 100-t1prob), loser_prob: Math.min(t1prob, 100-t1prob), key_factors: ["Historical win rate","Head-to-head record","Toss advantage"], confidence: "Medium" });
    }
    setMatchLoading(false);
  };

  return (
    <div ref={ref} style={{ minHeight:"100vh",background:"#020408",paddingTop:100,color:"#fff",fontFamily:"'Inter',sans-serif" }}>
      <div style={{ padding:"0 24px",maxWidth:900,margin:"0 auto" }}>
        <SectionHeader title="AI Predictions" sub="Statistical models trained on 13 seasons of IPL data" visible={vis} />
        <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:24 }}>
          {/* Match Winner */}
          <div style={{ background:"rgba(255,255,255,0.02)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:20,padding:28,opacity:vis?1:0,transform:vis?"translateY(0)":"translateY(30px)",transition:"all 0.6s ease" }}>
            <div style={{ fontSize:11,letterSpacing:3,color:"rgba(99,102,241,0.8)",textTransform:"uppercase",fontWeight:600,marginBottom:8 }}>Match Predictor</div>
            <h3 style={{ fontSize:20,fontWeight:800,color:"#fff",margin:"0 0 24px" }}>Who Will Win?</h3>
            {["team1","team2"].map(key => (
              <div key={key} style={{ marginBottom:12 }}>
                <div style={{ fontSize:11,color:"rgba(255,255,255,0.4)",marginBottom:6 }}>{key==="team1"?"Team 1":"Team 2"}</div>
                <select value={matchForm[key]} onChange={e => setMatchForm(p => ({...p,[key]:e.target.value}))}
                  style={{ width:"100%",background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.12)",borderRadius:8,color:"#fff",padding:"10px 12px",fontSize:13,cursor:"pointer" }}
                  disabled={matchLoading}>
                  {TEAMS_LIST.map(t => <option key={t} value={t} style={{ background:"#1e293b" }}>{t}</option>)}
                </select>
              </div>
            ))}
            <div style={{ marginBottom:12 }}>
              <div style={{ fontSize:11,color:"rgba(255,255,255,0.4)",marginBottom:6 }}>Venue</div>
              <select value={matchForm.venue} onChange={e => setMatchForm(p => ({...p,venue:e.target.value}))}
                style={{ width:"100%",background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.12)",borderRadius:8,color:"#fff",padding:"10px 12px",fontSize:13 }}
                disabled={matchLoading}>
                {VENUES_LIST.map(v => <option key={v} value={v} style={{ background:"#1e293b" }}>{v}</option>)}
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
      </div>
    </div>
  );
}

function PredictingAnimation({ phase, color = "#a5b4fc" }) {
  const msgs = ["Locking inputs...","Scanning match data...","Running AI model...","Generating prediction..."];
  return (
    <span style={{ display:"flex",alignItems:"center",justifyContent:"center",gap:10,color }}>
      <span style={{ animation:"spinBall 0.6s linear infinite",display:"inline-block",width:14,height:14,borderRadius:"50%",background:"radial-gradient(circle at 35% 35%, #ff6666, #cc1111)",flexShrink:0 }}></span>
      <span>{msgs[Math.min(phase,3)] || msgs[0]}</span>
      <style>{`@keyframes spinBall{from{transform:rotate(0)}to{transform:rotate(360deg)}}`}</style>
    </span>
  );
}

function MatchResult({ result, team1, team2 }) {
  const winColors = TEAM_COLORS[result.winner] || { primary:"#6366f1",accent:"#818cf8" };
  return (
    <div style={{ marginTop:20,background:`linear-gradient(135deg,${winColors.primary}22,rgba(0,0,0,0.4))`,border:`1px solid ${winColors.primary}55`,borderRadius:14,padding:20,animation:"revealCard 0.6s cubic-bezier(0.34,1.56,0.64,1)" }}>
      <div style={{ textAlign:"center",marginBottom:16 }}>
        <div style={{ fontSize:11,color:"rgba(255,255,255,0.5)",marginBottom:6 }}>AI PREDICTION</div>
        <div style={{ fontSize:22,fontWeight:900,color:winColors.accent }}>{result.winner}</div>
        <div style={{ fontSize:13,color:"rgba(255,255,255,0.5)" }}>will win — {result.confidence || "High"} confidence</div>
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
  const champColors = TEAM_COLORS[result.champion] || { primary:"#d97706",accent:"#f59e0b" };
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
            const tc = TEAM_COLORS[t.team] || { accent:"#6366f1",primary:"#4f46e5" };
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
      {page === "Dashboard" && <Dashboard />}
      {page === "Teams" && <TeamsPage />}
      {page === "Players" && <PlayersPage />}
      {page === "Predict" && <PredictPage />}
    </div>
  );
}