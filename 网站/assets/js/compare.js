
/* 对比看板：读取 window.SHIP_DATA */
(function(){
  const ALL = (window.SHIP_DATA || []);
  const state = {q:"", country:"all", type:"all", sort:"disp", dir:-1, sel:new Set()};
  const $ = id => document.getElementById(id);
  const fmt = (v,u="") => (v===null||v===undefined||v==="") ? '<span class="muted">—</span>' : (typeof v==="number" ? v.toLocaleString("zh-CN")+u : v+u);
  const esc = s => String(s??"").replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

  function filtered(){
    return ALL.filter(x=>{
      if(state.country!=="all" && x.country!==state.country) return false;
      if(state.type!=="all" && x.type_slug!==state.type) return false;
      if(state.q){
        const s=(x.name+" "+x.en+" "+x.country+" "+x.type+" "+x.note).toLowerCase();
        if(!s.includes(state.q.toLowerCase())) return false;
      }
      return true;
    }).sort((a,b)=>{
      let va=a[state.sort], vb=b[state.sort];
      if(va===null||va===undefined) va="";
      if(vb===null||vb===undefined) vb="";
      if(typeof va==="number" && typeof vb==="number") return (va-vb)*state.dir;
      return String(va).localeCompare(String(vb),"zh")*state.dir;
    });
  }

  function row(x){
    const sel=state.sel.has(x.id)?" sel":"";
    const low=x.confidence==="low"?' <span class="tag red">low</span>':(x.confidence==="medium"?' <span class="tag">约</span>':"");
    const name=x.url?`<a href="${x.url}" onclick="event.stopPropagation()">${esc(x.name)}</a>`:esc(x.name);
    return `<tr class="row${sel}" data-id="${x.id}">
      <td>${name}${low}</td>
      <td>${esc(x.country)}</td>
      <td>${esc(x.type)}</td>
      <td class="num">${x.year}</td>
      <td class="num">${fmt(x.disp," t")}</td>
      <td class="num">${fmt(x.length," m")}</td>
      <td class="num">${fmt(x.speed," kn")}</td>
      <td class="num">${x.power?fmt(x.power," shp"):"<span class='muted'>—</span>"}</td>
      <td class="num">${x.vls?x.vls:"—"}</td>
      <td>${esc(x.arm)}</td>
      <td>${esc(x.confidence)}</td>
    </tr>`;
  }

  function render(){
    const rows=filtered();
    $("tbody").innerHTML=rows.map(row).join("");
    $("shown").textContent=rows.length;
    $("total").textContent=ALL.length;
    $("selcount").textContent=state.sel.size;
    document.querySelectorAll("#tbody tr").forEach(tr=>{
      tr.addEventListener("click",()=>{
        const id=tr.dataset.id;
        if(state.sel.has(id)) state.sel.delete(id);
        else { if(state.sel.size>=4) return; state.sel.add(id); }
        render();
      });
    });
    bars();
  }

  function bars(){
    const sel=[...state.sel].map(id=>ALL.find(x=>x.id===id)).filter(Boolean);
    if(!sel.length){
      $("bars").innerHTML='<div class="metric"><div class="t">提示</div><div class="lbl"><span>选择 2–4 艘</span><b>—</b></div><div class="bar"><i style="width:0"></i></div></div>';
      $("notes").innerHTML="";
      return;
    }
    const metrics=[
      {k:"disp",t:"满载排水量",u:" t"},
      {k:"length",t:"舰长",u:" m"},
      {k:"speed",t:"最高航速",u:" kn"},
      {k:"power",t:"推进功率",u:" shp"},
      {k:"vls",t:"垂直发射单元",u:" 单元"}
    ];
    $("bars").innerHTML=metrics.map(m=>{
      const vals=ALL.map(x=>x[m.k]).filter(v=>typeof v==="number");
      const max=Math.max(...vals,1);
      return `<div class="metric"><div class="t">${m.t}</div>`+sel.map(x=>{
        const v=x[m.k], w=(typeof v==="number"?Math.min(100,Math.round(v/max*100)):0);
        return `<div class="row"><div class="lbl"><span>${esc(x.name)}</span><b>${typeof v==="number"?v.toLocaleString("zh-CN")+m.u:"—"}</b></div><div class="bar"><i class="${x.country==="中国"?"":"other"}" style="width:${w}%"></i></div></div>`;
      }).join("")+`</div>`;
    }).join("");
    $("notes").innerHTML="<b>结构备注：</b><ul>"+sel.map(x=>`<li><b>${esc(x.name)}</b>：${esc(x.note||"")} <span class="tag">${esc(x.confidence||"")}</span></li>`).join("")+"</ul>";
  }

  document.querySelectorAll(".compare-table th").forEach(th=>{
    th.addEventListener("click",()=>{
      const k=th.dataset.k; if(!k) return;
      if(state.sort===k) state.dir*=-1; else { state.sort=k; state.dir=1; }
      render();
    });
  });
  $("q").addEventListener("input",e=>{state.q=e.target.value;render();});
  $("country").addEventListener("change",e=>{state.country=e.target.value;render();});
  $("type").addEventListener("change",e=>{state.type=e.target.value;render();});
  $("clear").addEventListener("click",()=>{state.sel.clear();render();});
  render();
})();
