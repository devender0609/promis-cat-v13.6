"use client";
import React, { useEffect, useMemo, useState } from "react";
import { Bar } from "react-chartjs-2";
import jsPDF from "jspdf";
import "chart.js/auto";

/** Local IRT (GRM) CAT — synthetic calibrations (non-PROMIS) */
const domains = [
  "Physical Function",
  "Pain Interference",
  "Fatigue",
  "Anxiety",
  "Depression",
  "Ability to Participate in Social Roles",
];

function bankFor(domain){
  const mk=(prompt,a,b)=>({prompt,a,b});
  switch(domain){
    case "Physical Function":
      return [
        mk("Are you able to walk briskly outdoors?", 1.6, [-1.6,-0.8,0.2,1.2]),
        mk("Can you climb one flight of stairs without resting?", 1.8, [-1.4,-0.6,0.4,1.3]),
        mk("Can you carry a heavy grocery bag?", 1.4, [-1.2,-0.4,0.6,1.6]),
        mk("Can you stand for 30 minutes?", 1.1, [-1.0,-0.2,0.8,1.7]),
        mk("Can you bend to pick up a small object from the floor?", 1.2, [-1.3,-0.5,0.5,1.5]),
        mk("Are you able to get in and out of a car?", 1.0, [-1.8,-0.9,0.2,1.1]),
        mk("Are you able to reach overhead?", 0.9, [-1.5,-0.7,0.3,1.4]),
        mk("Can you lift 10 pounds to shoulder height?", 1.5, [-1.1,-0.3,0.7,1.7])
      ];
    case "Pain Interference":
      return [
        mk("In the past 7 days, pain made it hard to do your usual activities.", 1.7, [-1.8,-0.8,0.2,1.2]),
        mk("Pain kept you from standing for long.", 1.5, [-1.6,-0.7,0.3,1.3]),
        mk("Pain interfered with enjoying social activities.", 1.6, [-1.4,-0.6,0.4,1.4]),
        mk("Pain made it hard to concentrate.", 1.3, [-1.2,-0.4,0.6,1.6]),
        mk("Pain disrupted your sleep.", 1.2, [-1.0,0.0,0.9,1.8]),
        mk("Pain affected your mood.", 1.0, [-1.3,-0.3,0.7,1.7]),
        mk("Because of pain, you limited time with others.", 1.4, [-1.5,-0.5,0.5,1.5]),
        mk("Pain made it hard to work around the home.", 1.8, [-1.7,-0.9,0.1,1.1])
      ];
    case "Fatigue":
      return [
        mk("I felt unusually tired.", 1.5, [-1.8,-0.8,0.2,1.2]),
        mk("I had trouble starting things because I was tired.", 1.6, [-1.6,-0.7,0.3,1.3]),
        mk("I felt exhausted.", 1.8, [-1.4,-0.6,0.4,1.4]),
        mk("I felt tired even after resting.", 1.3, [-1.2,-0.4,0.6,1.6]),
        mk("I was too tired to enjoy things I like.", 1.2, [-1.0,0.0,0.9,1.8]),
        mk("I needed to nap during the day.", 1.0, [-1.3,-0.3,0.7,1.7]),
        mk("I felt physically drained.", 1.4, [-1.5,-0.5,0.5,1.5]),
        mk("I lacked energy.", 1.7, [-1.7,-0.9,0.1,1.1])
      ];
    case "Anxiety":
      return [
        mk("I felt nervous.", 1.6, [-1.6,-0.7,0.3,1.3]),
        mk("I had difficulty relaxing.", 1.5, [-1.4,-0.6,0.4,1.4]),
        mk("I felt fearful.", 1.7, [-1.8,-0.8,0.2,1.2]),
        mk("I worried about many things.", 1.4, [-1.2,-0.4,0.6,1.6]),
        mk("I felt uneasy.", 1.1, [-1.0,0.0,0.9,1.8]),
        mk("I felt tense.", 1.2, [-1.3,-0.3,0.7,1.7]),
        mk("I had sudden feelings of panic.", 1.8, [-1.7,-0.9,0.1,1.1]),
        mk("I felt on edge.", 1.3, [-1.5,-0.5,0.5,1.5])
      ];
    case "Depression":
      return [
        mk("I felt sad.", 1.7, [-1.7,-0.8,0.2,1.2]),
        mk("I had trouble enjoying things.", 1.6, [-1.6,-0.7,0.3,1.3]),
        mk("I felt hopeless.", 1.9, [-1.4,-0.5,0.5,1.4]),
        mk("I felt like a failure.", 1.5, [-1.2,-0.4,0.6,1.6]),
        mk("I felt worthless.", 1.4, [-1.0,0.0,0.9,1.8]),
        mk("I felt disappointed in myself.", 1.1, [-1.3,-0.3,0.7,1.7]),
        mk("I felt lonely.", 1.2, [-1.5,-0.5,0.5,1.5]),
        mk("I had little interest in doing things.", 1.8, [-1.7,-0.9,0.1,1.1])
      ];
    case "Ability to Participate in Social Roles":
      return [
        mk("I was able to do my usual work.", 1.4, [-1.6,-0.7,0.3,1.4]),
        mk("I could participate in social activities.", 1.6, [-1.5,-0.6,0.4,1.5]),
        mk("I fulfilled my family responsibilities.", 1.3, [-1.3,-0.4,0.6,1.6]),
        mk("I maintained friendships.", 1.0, [-1.1,-0.3,0.7,1.7]),
        mk("I was satisfied with my social roles.", 1.2, [-1.4,-0.5,0.5,1.5]),
        mk("I could spend time with friends.", 1.1, [-1.2,-0.4,0.6,1.6]),
        mk("I could manage my responsibilities.", 1.5, [-1.7,-0.8,0.2,1.2]),
        mk("I kept up with daily activities.", 1.7, [-1.8,-0.9,0.1,1.1])
      ];
    default: return [];
  }
}

const responseOptions = ["Never","Rarely","Sometimes","Often","Always"];
const symptomDomains = new Set(["Fatigue","Pain Interference","Anxiety","Depression"]);
const functionDomains = new Set(["Physical Function","Ability to Participate in Social Roles"]);

function logistic(x){ return 1/(1+Math.exp(-x)); }
function grmCategoryProbs(theta,a,b){
  const F=[1.0];
  for(let k=0;k<b.length;k++) F.push(logistic(a*(theta-b[k])));
  F.push(0.0);
  const m=5, P=new Array(m).fill(0);
  for(let k=0;k<m;k++) P[k]=F[k]-F[k+1];
  return P;
}
function grmCategoryDerivs(theta,a,b){
  const F=[1.0], dF=[0.0];
  for(let k=0;k<b.length;k++){ const z=a*(theta-b[k]); const fk=logistic(z); F.push(fk); dF.push(a*fk*(1-fk)); }
  F.push(0.0); dF.push(0.0);
  const m=5, dP=new Array(m).fill(0);
  for(let k=0;k<m;k++) dP[k]=dF[k]-dF[k+1];
  return dP;
}
function itemInformation(theta,item){
  const P=grmCategoryProbs(theta,item.a,item.b);
  const dP=grmCategoryDerivs(theta,item.a,item.b);
  let info=0; for(let k=0;k<P.length;k++){ const pk=Math.max(P[k],1e-9); info+=(dP[k]*dP[k])/pk; } return info;
}
function prior(theta){ return 0.3989422804*Math.exp(-0.5*theta*theta); }
function eapTheta(resps){
  const grid=[]; for(let t=-4;t<=4.0001;t+=0.1) grid.push(parseFloat(t.toFixed(1)));
  let w=grid.map(()=>0);
  for(let i=0;i<grid.length;i++){
    const th=grid[i]; let logp=Math.log(prior(th)+1e-12);
    for(const r of resps){ const P=grmCategoryProbs(th,r.a,r.b); logp+=Math.log(P[r.respIndex]+1e-12); }
    w[i]=logp;
  }
  const mx=Math.max(...w); w=w.map(x=>Math.exp(x-mx));
  const Z=w.reduce((a,b)=>a+b,0); const norm=w.map(x=>x/Z);
  const mean=norm.reduce((acc,wi,i)=>acc+wi*grid[i],0);
  const var_=norm.reduce((acc,wi,i)=>acc+wi*(grid[i]-mean)**2,0);
  return { theta:mean, se:Math.sqrt(var_) };
}

function categoryFor(domain,t){
  if (symptomDomains.has(domain)){
    if (t < 45) return {label:"None–Mild", color:"bg-emerald-500"};
    if (t <= 55) return {label:"Average", color:"bg-sky-500"};
    if (t <= 65) return {label:"Moderate", color:"bg-amber-500"};
    return {label:"Severe", color:"bg-rose-500"};
  } else {
    if (t >= 60) return {label:"Above Average", color:"bg-emerald-500"};
    if (t >= 55) return {label:"Slightly Above", color:"bg-sky-500"};
    if (t >= 45) return {label:"Average", color:"bg-indigo-500"};
    if (t >= 35) return {label:"Mild Limitation", color:"bg-amber-500"};
    return {label:"Moderate–Severe Limitation", color:"bg-rose-500"};
  }
}
function interpret(domain,t){
  const base="PROMIS-style T-score (mean 50, SD 10).";
  const dir=symptomDomains.has(domain)?"Higher scores indicate MORE of the symptom/problem.":"Higher scores indicate BETTER function/ability.";
  let band=t<40?"Well below average (≤1 SD)":t<45?"Slightly below average":t<=55?"Average range":t<=60?"Slightly above average":"Well above average (≥1 SD)";
  let meaning;
  if (symptomDomains.has(domain)) meaning=t<45?"fewer/less severe symptoms than most people":t<=55?"symptom levels similar to most people":"more/more severe symptoms than most people";
  else meaning=t<45?"lower function/participation than most people":t<=55?"function/participation similar to most people":"better function/greater participation than most people";
  return `${band}. ${base} ${dir} For ${domain.toLowerCase()}, this suggests ${meaning}.`;
}

function Button({children,className="",variant="base",...props}){
  let v="btn"; if(variant==="primary") v+=" btn-primary"; if(variant==="success") v+=" btn-success"; if(variant==="print") v+=" btn-print";
  return (<button className={`${v} ${className}`} {...props}>{children}</button>);
}

export default function App(){
  const [domainIndex,setDomainIndex]=useState(0);
  const domain=domains[domainIndex];
  const bank=useMemo(()=>bankFor(domain),[domain]);
  const [admin,setAdmin]=useState([]);
  const [resps,setResps]=useState([]);
  const [theta,setTheta]=useState(0);
  const [se,setSe]=useState(1.0);
  const [currentIdx,setCurrentIdx]=useState(null);
  const [finals,setFinals]=useState([]);
  const [summary,setSummary]=useState(false);
  const minItems=4, maxItems=10, targetSE=0.32;

  // start new domain
  useEffect(()=>{
    setAdmin([]); setResps([]); setTheta(0); setSe(1.0);
    let best=0,bestI=-1; for(let i=0;i<bank.length;i++){ const inf=itemInformation(0,bank[i]); if(inf>bestI){bestI=inf;best=i;} }
    setCurrentIdx(best);
  },[bank]);

  function selectNext(th){
    let best=-1, bestI=-1; for(let i=0;i<bank.length;i++){ if(admin.includes(i)) continue; const inf=itemInformation(th,bank[i]); if(inf>bestI){bestI=inf; best=i;} }
    return best;
  }

  function answer(respIndex){
    const newAdmin=[...admin, currentIdx];
    const newResps=[...resps, { idx: currentIdx, respIndex }];
    setAdmin(newAdmin); setResps(newResps);
    const eap=eapTheta(newResps.map(r=>({a:bank[r.idx].a,b:bank[r.idx].b,respIndex:r.respIndex})));
    const th=eap.theta, s=eap.se; setTheta(th); setSe(s);
    const answered=newResps.length;
    if ((answered>=minItems && s<=targetSE) || answered>=maxItems){
      const tScore=Math.round(50+10*th);
      const entry={domain,tScore,se:Math.round(s*100)/100};
      const all=[...finals, entry]; setFinals(all);
      if (domainIndex<domains.length-1) setDomainIndex(d=>d+1); else setSummary(true);
      return;
    }
    setCurrentIdx(selectNext(th));
  }

  // progress circle values
  const totalSteps=maxItems;
  const currentSteps=resps.length;
  const pct=currentSteps/totalSteps;
  const ringSize=96, stroke=10, radius=(ringSize-stroke)/2, circumference=2*Math.PI*radius, offset=circumference*(1-pct);

  if (summary){
    const data={ labels: finals.map(f=>f.domain), datasets:[{ label:"T-scores", data: finals.map(f=>f.tScore) }] };
    return (
      <div className="min-h-screen bg-cover bg-center flex items-center justify-center p-6 sm:p-10" style={{backgroundImage:"url('/clinic.jpg')",backgroundRepeat:"no-repeat"}}>
        <div className="p-6 sm:p-10 rounded-3xl shadow-soft w-full max-w-6xl bg-white/80 backdrop-blur">
          <div className="flex flex-col items-start gap-1 mb-6">
            <div className="header-title">Health Survey Summary</div>
            <div className="header-sub">Texas Spine and Scoliosis</div>
          </div>

          <div className="bg-white rounded-2xl p-6 mb-8 shadow-soft"><Bar data={data} /></div>

          <div className="overflow-x-auto mb-8">
            <table className="min-w-full text-left">
              <thead className="uppercase tracking-wide text-slate-500 text-sm">
                <tr><th className="py-3 pr-4">Domain</th><th className="py-3 pr-4">T-score</th><th className="py-3 pr-4">Category</th><th className="py-3">Brief explanation</th></tr>
              </thead>
              <tbody className="text-base">
                {finals.map((e,i)=>{
                  const cat=categoryFor(e.domain,e.tScore);
                  const isAlert = ( (symptomDomains.has(e.domain) && e.tScore>=65) || (functionDomains.has(e.domain) && e.tScore<35) );
                  return (
                    <tr key={i} className={`border-t border-slate-200 ${isAlert? "bg-rose-50":""}`}>
                      <td className="py-4 pr-4 font-semibold">{e.domain}</td>
                      <td className={`py-4 pr-4 font-bold ${isAlert? "text-rose-600":"text-indigo-700"}`}>{e.tScore} <span className="opacity-70 text-sm">(SE {e.se})</span></td>
                      <td className="py-4 pr-4"><span className={`badge ${cat.color} text-white border-0`}>{cat.label}</span></td>
                      <td className="py-4 text-slate-700">{interpret(e.domain,e.tScore)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap gap-3 justify-center">
            <Button variant="primary" onClick={()=>{
              const doc=new jsPDF();
              doc.setFontSize(18); doc.text("Texas Spine and Scoliosis, Austin TX",20,20);
              doc.setFontSize(14); doc.text("PROMIS-style CAT Results",20,30);
              finals.forEach((e,i)=>{
                const y=45+i*24; const cat=categoryFor(e.domain,e.tScore).label;
                doc.setFontSize(12); doc.text(`${e.domain}: T-score ${e.tScore} (${cat}) (SE ${e.se})`,20,y);
                doc.setFontSize(10); doc.text(doc.splitTextToSize(interpret(e.domain,e.tScore),170),20,y+8);
              });
              doc.save("PROMIS_style_results.pdf");
            }}>Export PDF</Button>
            <Button variant="success" onClick={()=> window.location.href="mailto:?subject=PROMIS-style CAT Results - Texas Spine and Scoliosis&body=Attached or see on screen."}>Email Results</Button>
            <Button variant="print" onClick={()=> window.print()}>Print</Button>
            <Button onClick={()=> window.location.href="https://texasspineandscoliosis.com/"}>Submit & Finish</Button>
          </div>

          <p className="text-center text-lg mt-8 text-slate-600">Thank you for taking the survey.</p>
        </div>
      </div>
    );
  }

  const item = bank[currentIdx ?? 0];

  return (
    <div className="min-h-screen p-6 sm:p-12 bg-cover bg-center flex flex-col justify-center items-center" style={{backgroundImage:"url('/clinic.jpg')",backgroundRepeat:"no-repeat"}}>
      <div className="w-full max-w-4xl">
        <div className="mb-6 text-center">
          <div className="header-title">Health Survey</div>
          <div className="header-sub">Texas Spine and Scoliosis</div>
          <div className="domain-chip">
            <span className="badge text-slate-700">{domains[domainIndex]}</span>
          </div>
        </div>

        <div className="card text-center">
          <div className="text-2xl sm:text-4xl font-semibold leading-snug mb-10 text-slate-900">{item.prompt}</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {["Never","Rarely","Sometimes","Often","Always"].map((label, idx)=> (
              <Button key={label} onClick={()=> answer(idx)} className="py-6 w-full text-xl" variant="primary">{label}</Button>
            ))}
          </div>

          {/* progress ring */}
          <div className="flex justify-center mt-8">
            <svg width="96" height="96" className="progress-ring">
              <circle cx="48" cy="48" r={radius} stroke="#e5e7eb" strokeWidth={stroke} fill="transparent" />
              <circle cx="48" cy="48" r={radius} stroke="#2563eb" strokeWidth={stroke} strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" fill="transparent" />
            </svg>
          </div>
          <div className="text-sm text-slate-500 mt-2">{Math.round(pct*100)}% complete</div>
        </div>
      </div>
    </div>
  );
}
