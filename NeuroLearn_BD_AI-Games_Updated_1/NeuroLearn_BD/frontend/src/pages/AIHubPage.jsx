import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SectionTitle from '../components/SectionTitle';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function AIHubPage(){
  const {token}=useAuth(); const navigate=useNavigate(); const [children,setChildren]=useState([]); const [childId,setChildId]=useState(''); const [fact,setFact]=useState(null); const [story,setStory]=useState(null); const [rank,setRank]=useState(null); const [status,setStatus]=useState(null); const [error,setError]=useState('');
  const [question,setQuestion]=useState(''); const [chatLog,setChatLog]=useState([]); const [asking,setAsking]=useState(false);
  const load=async(id)=>{ if(!id)return; try{ const [f,s,g]=await Promise.all([api.getFunFact(id,token),api.getStory(id,token),api.getGamification(id,token)]); setFact(f);setStory(s);setRank(g);}catch(e){setError(e.message)} };
  useEffect(()=>{Promise.all([api.getChildren(token),api.getAIStatus()]).then(([c,a])=>{setChildren(c.children||[]);setStatus(a);if(c.children?.[0])setChildId(String(c.children[0].id));}).catch(e=>setError(e.message));},[token]);
  useEffect(()=>{load(childId)},[childId]);
  const askMimi=async()=>{
    const q=question.trim();
    if(!q||asking)return;
    setAsking(true);
    setChatLog(log=>[...log,{role:'child',text:q}]);
    setQuestion('');
    try{
      const res=await api.askAssistant({childId,question:q},token);
      setChatLog(log=>[...log,{role:'mimi',text:res.answer}]);
    }catch(e){
      setChatLog(log=>[...log,{role:'mimi',text:"Sorry, I couldn't think of an answer right now. Please try again!"}]);
    }finally{setAsking(false);}
  };
  return <div className="page-stack"><section className="surface surface-pad"><SectionTitle eyebrow="AI Learning Buddy" title="Mimi is ready to teach! 🐼" description="AI-generated facts, stories and personalized learning content. Local Ollama mode is designed to avoid paid AI APIs."/>
    <div className="form-grid two"><div className="field"><label>Child</label><select value={childId} onChange={e=>setChildId(e.target.value)}>{children.map(c=><option key={c.id} value={c.id}>{c.name} — Age {c.age}</option>)}</select></div><div className="content-card card-pad"><strong>AI status</strong><p className="helper">{status?.provider || 'Checking...'} · {status?.model || ''}</p><span className="tag">Payment required: No</span></div></div>
  </section>
  <section className="dashboard-grid two"><div className="surface surface-pad"><span className="eyebrow">Mimi's daily fact</span><h2>🐼 {fact?.topic || 'Fun Fact'}</h2><p>{fact?.fact || 'Loading...'}</p>{fact?.question&&<div className="quiz-feedback">Think about it: {fact.question}</div>}</div>
  <div className="surface surface-pad"><span className="eyebrow">Rank & points</span><h2>Rank {rank?.rank?.position || 1}: {rank?.rank?.name || 'Beginner'}</h2><p className="helper">{rank?.points || 0} points · {rank?.pointsToNext || 0} points to next rank</p><div className="hero-actions"><button className="btn btn-primary" onClick={()=>navigate('/friends-quiz')}>Play Time Quiz</button><button className="btn btn-secondary" onClick={()=>navigate(`/child/${childId}/stickers`)}>Sticker Album</button></div></div></section>
  <section className="surface surface-pad"><SectionTitle eyebrow="AI Learning Assistant" title="Ask Mimi a question! 💬" description="Type a simple, safe question like 'Why is the sky blue?' and Mimi will explain in a way a child can understand."/>
    <div className="content-card card-pad" style={{maxHeight:280,overflowY:'auto',display:'flex',flexDirection:'column',gap:'0.6rem'}}>
      {chatLog.length===0 && <span className="helper">No questions yet. Try asking Mimi something!</span>}
      {chatLog.map((entry,i)=>(
        <div key={i} className={entry.role==='child'?'quiz-feedback':'helper'} style={entry.role==='child'?{alignSelf:'flex-end',background:'#e0f2fe',padding:'0.5rem 0.8rem',borderRadius:8}:{background:'#f1f5f9',padding:'0.5rem 0.8rem',borderRadius:8}}>
          <strong>{entry.role==='child'?'You: ':'Mimi 🐼: '}</strong>{entry.text}
        </div>
      ))}
      {asking && <span className="helper">Mimi is thinking...</span>}
    </div>
    <div className="form-grid two" style={{marginTop:'0.8rem'}}>
      <input type="text" value={question} placeholder="e.g. Why is the sky blue?" onChange={e=>setQuestion(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')askMimi();}} />
      <button className="btn btn-primary" type="button" onClick={askMimi} disabled={asking || !question.trim()}>Ask Mimi</button>
    </div>
  </section>
  <section className="surface surface-pad"><SectionTitle eyebrow="AI story" title={story?.unlocked ? story.story?.title : 'Story locked'} description={story?.unlocked ? `Unlocked after ${story.story?.unlock_milestone} completed quizzes.` : `Complete ${story?.nextUnlock || 30} quizzes to unlock your first AI story.`}/>{story?.unlocked?<article className="content-card card-pad"><p style={{whiteSpace:'pre-wrap',lineHeight:1.8}}>{story.story.story_content}</p><strong>Lesson: {story.story.lesson}</strong></article>:<div className="empty-state">Completed quizzes: {story?.completedQuizzes||0} / {story?.nextUnlock||30}</div>}</section>{error&&<div className="quiz-feedback">{error}</div>}</div>
}
