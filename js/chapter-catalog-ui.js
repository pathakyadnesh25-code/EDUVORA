/* EDUVORA chapter catalogue and student chapter progress. */
(() => {
  "use strict";
  const catalog = window.EDUVORA_SYLLABUS_CATALOG;
  if (!catalog) return;
  const params = new URLSearchParams(location.search);
  const examId = params.get("exam") || "jee-main";
  const exam = catalog.getExam(examId);
  const subjectName = params.get("subjectName") || params.get("subject") || "";
  const normal = value => String(value||"").toLowerCase().replace(/[^a-z0-9]/g,"");
  const subjectKey = Object.keys(exam?.subjects||{}).find(k=>normal(k)===normal(subjectName)) || Object.keys(exam?.subjects||{})[0];
  const escape = value => String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const storageKey = (exam,subject,chapter) => "eduvora:chapter-progress:v1:"+[exam,subject,chapter].join(":");
  const read = key => {try{return JSON.parse(localStorage.getItem(key)||"{}");}catch(_){return {};}};
  const write = (key,value) => {try{localStorage.setItem(key,JSON.stringify(value));}catch(_){}};

  function renderChapterIndex(){
    const list=document.querySelector("[data-chapter-list]");
    if(!list||!exam||!subjectKey)return;
    const chapters=exam.subjects[subjectKey];
    document.querySelector("[data-selected-exam-name]")?.replaceChildren(document.createTextNode(exam.name));
    document.querySelector("[data-selected-subject-name]")?.replaceChildren(document.createTextNode(subjectKey));
    document.querySelector("[data-chapter-count]")?.replaceChildren(document.createTextNode(String(chapters.length)));
    const render=()=>{
      const query=(document.querySelector("[data-chapter-search]")?.value||"").toLowerCase();
      const filter=document.querySelector("[data-chapter-filter]")?.value||"all";
      const items=chapters.map((name,index)=>({name,index,slug:catalog.slug(name)})).filter(item=>{
        const p=read(storageKey(examId,subjectKey,item.slug));
        const done=!!p.chapterComplete;
        return item.name.toLowerCase().includes(query) && (filter==="all"||(filter==="completed"&&done)||(filter==="pending"&&!done));
      });
      list.innerHTML=items.map(item=>{
        const p=read(storageKey(examId,subjectKey,item.slug));
        const completed=p.chapterComplete?100:Math.round((["notes","formulas","videos","pyq"].filter(k=>p[k]).length/4)*100);
        const href="chapter.html?catalogChapter="+encodeURIComponent(item.slug)+"&chapterName="+encodeURIComponent(item.name)+"&exam="+encodeURIComponent(examId)+"&subjectName="+encodeURIComponent(subjectKey)+"&chapterNumber="+(item.index+1);
        return '<a class="chapter-card" data-chapter-card data-completed="'+(p.chapterComplete?"true":"false")+'" href="'+href+'"><div class="chapter-card__content"><span class="hero-eyebrow">CHAPTER '+String(item.index+1).padStart(2,"0")+'</span><h3>'+escape(item.name)+'</h3><p>Open chapter workspace · Notes · 3D lessons · Practice · Progress</p><div class="chapter-progress-track"><div class="chapter-progress-fill" style="width:'+completed+'%"></div></div><small>'+completed+'% completed · '+(p.practiceSolved||0)+' practice solved</small></div><span aria-hidden="true">↗</span></a>';
      }).join("")||'<div class="chapter-empty"><h2>No chapters match</h2><p>Try another search or filter.</p></div>';
      document.querySelector("[data-chapter-progress-percentage]")?.replaceChildren(document.createTextNode("—"));
      document.querySelector("[data-chapters-completed]")?.replaceChildren(document.createTextNode(String(chapters.filter(n=>read(storageKey(examId,subjectKey,catalog.slug(n))).chapterComplete).length)));
      document.querySelector("[data-chapters-remaining]")?.replaceChildren(document.createTextNode(String(chapters.length-chapters.filter(n=>read(storageKey(examId,subjectKey,catalog.slug(n))).chapterComplete).length)));
    };
    document.querySelector("[data-chapter-search]")?.addEventListener("input",render);
    document.querySelector("[data-chapter-filter]")?.addEventListener("change",render);
    document.querySelector("[data-chapter-sort]")?.addEventListener("change",e=>{
      const mode=e.target.value;
      if(mode==="az")chapters.sort((a,b)=>a.localeCompare(b));
      if(mode==="za")chapters.sort((a,b)=>b.localeCompare(a));
      render();
    });
    render();
  }

  function renderChapterDetail(){
    const slug=params.get("catalogChapter");
    if(!slug)return;
    const name=params.get("chapterName")||slug.replace(/-/g," ").replace(/\b\w/g,c=>c.toUpperCase());
    const subject=params.get("subjectName")||"Subject";
    const number=params.get("chapterNumber")||"—";
    const key=storageKey(examId,subject,slug);
    const state=read(key);
    state.manualPracticeSolved = Number.isFinite(Number(state.manualPracticeSolved)) ? Math.max(0, Number(state.manualPracticeSolved)) : Math.max(0, Number(state.practiceSolved) || 0);
    state.practiceQuestionIds = Array.isArray(state.practiceQuestionIds) ? state.practiceQuestionIds : [];
    state.correctPracticeQuestionIds = Array.isArray(state.correctPracticeQuestionIds) ? state.correctPracticeQuestionIds : [];
    state.pyqQuestionIds = Array.isArray(state.pyqQuestionIds) ? state.pyqQuestionIds : [];
    const title=document.querySelector("[data-learning-chapter-title]");
    if(title)title.textContent=name;
    document.querySelector("[data-learning-chapter-description]")?.replaceChildren(document.createTextNode("Your chapter workspace: track what you study, explore learning resources and monitor practice progress. Actual notes, videos and question banks will be added in the content phase."));
    document.querySelector("[data-learning-exam]")?.replaceChildren(document.createTextNode(exam?.name||examId));
    document.querySelector("[data-learning-subject]")?.replaceChildren(document.createTextNode(subject));
    document.querySelector("[data-learning-chapter-number]")?.replaceChildren(document.createTextNode("Chapter "+number));
    const progress=document.querySelector(".learning-progress");
    const resourceTabs=document.querySelector(".learning-tabs");
    if(progress){
      progress.insertAdjacentHTML("afterend",'<section class="chapter-student-dashboard" data-chapter-student-dashboard><div class="csd-heading"><div><span class="hero-eyebrow">YOUR LEARNING JOURNEY</span><h2>Chapter Activity & Completion</h2><p>Progress is saved in this browser until student-account syncing is connected.</p></div><div class="csd-ring" data-csd-ring><strong data-csd-percent>0%</strong><small>complete</small></div></div><div class="csd-stats"><article><strong data-csd-studied>0/4</strong><span>Learning milestones</span></article><article><strong data-csd-practice>0</strong><span>Practice questions attempted</span></article><article><strong data-csd-correct>0</strong><span>Correct practice answers</span></article><article><strong data-csd-pyq>0</strong><span>Authentic PYQs attempted</span></article><article><strong data-csd-status>Not started</strong><span>Chapter status</span></article></div><div class="csd-body"><div><h3>What have you studied?</h3><p>Tick a milestone after completing it. The completion percentage updates automatically.</p><div class="csd-checks"><label><input type="checkbox" data-csd-check="notes"> <span><b>Study notes</b><small>Read and understand chapter concepts</small></span></label><label><input type="checkbox" data-csd-check="formulas"> <span><b>Formula revision</b><small>Review important formulas and definitions</small></span></label><label><input type="checkbox" data-csd-check="videos"> <span><b>Video / 3D lessons</b><small>Complete the chapter visual lesson</small></span></label><label><input type="checkbox" data-csd-check="pyq"> <span><b>PYQ revision</b><small>Attempt and review previous-year questions</small></span></label></div></div><div class="csd-practice"><h3>Practice question tracker</h3><p>Record questions you have genuinely solved for this chapter.</p><div class="csd-counter"><button type="button" data-csd-minus aria-label="Decrease solved count">−</button><strong data-csd-practice-value>0</strong><button type="button" data-csd-plus aria-label="Add solved question">+</button></div><small>Counts are manually recorded on this device for now.</small><button type="button" class="btn btn-outline btn-sm" data-csd-reset>Reset chapter progress</button></div></div><div class="csd-topic-placeholder"><b>Topics studied</b><span>Topic-wise content and automatic tracking will be connected when chapter notes and lessons are added.</span></div></section>');
    }
    if(resourceTabs)resourceTabs.insertAdjacentHTML("beforebegin",'<div class="csd-content-notice"><b>Learning content setup phase</b><span>Chapter names and progress tracking are available now. Verified notes, formulas, chapter-specific 3D videos and practice sets will be added in the next content phase.</span></div>');
    const update=()=>{
      const done=["notes","formulas","videos","pyq"].filter(k=>state[k]).length;
      const pct=state.chapterComplete?100:Math.round(done/4*100);
      document.querySelector("[data-learning-progress-percentage]")?.replaceChildren(document.createTextNode(pct+"%"));
      const bar=document.querySelector("[data-learning-progress-bar]");
      if(bar)bar.style.width=pct+"%";
      const track=document.querySelector("[data-learning-progress]");
      if(track)track.setAttribute("aria-valuenow",String(pct));
      document.querySelector("[data-csd-percent]")?.replaceChildren(document.createTextNode(pct+"%"));
      document.querySelector("[data-csd-studied]")?.replaceChildren(document.createTextNode(done+"/4"));
      state.practiceSolved = state.manualPracticeSolved + state.practiceQuestionIds.length;
      document.querySelector("[data-csd-practice]")?.replaceChildren(document.createTextNode(String(state.practiceSolved)));
      document.querySelector("[data-csd-practice-value]")?.replaceChildren(document.createTextNode(String(state.practiceSolved)));
      document.querySelector("[data-csd-correct]")?.replaceChildren(document.createTextNode(String(state.correctPracticeQuestionIds.length)));
      document.querySelector("[data-csd-pyq]")?.replaceChildren(document.createTextNode(String(state.pyqQuestionIds.length)));
      document.querySelector("[data-csd-status]")?.replaceChildren(document.createTextNode(state.chapterComplete?"Completed":done?"In progress":"Not started"));
      const ring=document.querySelector("[data-csd-ring]");if(ring)ring.style.setProperty("--csd-progress",pct+"%");
      document.querySelectorAll("[data-csd-check]").forEach(input=>input.checked=!!state[input.dataset.csdCheck]);
      const mark=document.querySelector("[data-learning-mark-complete]");
      if(mark){mark.textContent=state.chapterComplete?"Chapter Completed ✓":"Mark Chapter Complete";mark.setAttribute("aria-pressed",String(!!state.chapterComplete));}
      write(key,state);
    };
    document.addEventListener("change",e=>{if(e.target.matches("[data-csd-check]")){state[e.target.dataset.csdCheck]=e.target.checked;update();}});
    document.addEventListener("eduvora:learning:resourcecompleted", e => {
      const type = e.detail?.resourceType;
      const milestone = type === "note" ? "notes" : type === "formula" ? "formulas" : type === "video" ? "videos" : null;
      if (milestone) { state[milestone] = true; update(); }
    });
    document.addEventListener("eduvora:learning:questionanswered", e => {
      const detail = e.detail || {};
      const id = String(detail.questionId || "");
      if (!id) return;
      if (detail.questionType === "pyq") {
        if (!state.pyqQuestionIds.includes(id)) state.pyqQuestionIds.push(id);
        state.pyq = true;
      } else if (detail.questionType === "practice") {
        if (!state.practiceQuestionIds.includes(id)) state.practiceQuestionIds.push(id);
        if (detail.isCorrect && !state.correctPracticeQuestionIds.includes(id)) state.correctPracticeQuestionIds.push(id);
      }
      update();
    });
    document.addEventListener("eduvora:learning:chaptercompleted", e => {
      if (e.detail?.chapterId && e.detail.chapterId !== document.documentElement.dataset.chapterId) return;
      state.chapterComplete = true;
      update();
    });
    document.addEventListener("click",e=>{
      if(e.target.closest("[data-csd-plus]")){state.manualPracticeSolved=Math.max(0,(state.manualPracticeSolved||0)+1);update();}
      if(e.target.closest("[data-csd-minus]")){state.manualPracticeSolved=Math.max(0,(state.manualPracticeSolved||0)-1);update();}
      if(e.target.closest("[data-csd-reset]")&&confirm("Reset this chapter's progress on this device?")){Object.keys(state).forEach(k=>delete state[k]);state.manualPracticeSolved=0;state.practiceQuestionIds=[];state.correctPracticeQuestionIds=[];state.pyqQuestionIds=[];update();}
    });
    update();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>{renderChapterIndex();renderChapterDetail();},{once:true});
  else {renderChapterIndex();renderChapterDetail();}
})();