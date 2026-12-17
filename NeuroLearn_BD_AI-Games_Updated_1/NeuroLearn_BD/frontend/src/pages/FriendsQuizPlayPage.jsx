import {useEffect,useState} from 'react';import {useParams,useNavigate} from 'react-router-dom';import {api} from '../services/api';import {useAuth} from '../context/AuthContext';

export default function FriendsQuizPlayPage(){
  const {id}=useParams();const nav=useNavigate();const {token}=useAuth();
  const [data,setData]=useState(null);
  const [i,setI]=useState(0);
  const [sel,setSel]=useState('');
  const [correct,setCorrect]=useState(0);
  const [myAnswers,setMyAnswers]=useState([]);
  const [started,setStarted]=useState(Date.now());
  const [done,setDone]=useState(false);
  const [message,setMessage]=useState('');

  useEffect(()=>{
    const s=sessionStorage.getItem(`friends-room-${id}`);
    if(s)setData(JSON.parse(s));else api.getRoom(id,token).then(setData);
  },[id]);

  useEffect(()=>{
    if(!done||data?.status==='completed')return;
    const t=setInterval(()=>{ api.getRoom(id,token).then(setData).catch(()=>{}); },1500);
    return ()=>clearInterval(t);
  },[done,data?.status,id,token]);

  const q=data?.questions?.[i];

  const submit=async()=>{
    if(!sel)return;
    const ok=String(sel)===String(q.correctAnswer);
    const next=correct+(ok?1:0);
    const record=[...myAnswers,{prompt:q.prompt,yourAnswer:sel,correctAnswer:q.correctAnswer,isCorrect:ok}];
    setCorrect(next);setMyAnswers(record);setSel('');
    if(i+1<(data.questions?.length||0)){setI(i+1);return;}
    const childId=Number(sessionStorage.getItem(`friends-child-${id}`)||localStorage.getItem('neurolearn_active_child_id'));
    const r=await api.submitRoom(id,{childId,correctAnswers:next,elapsedMs:Date.now()-started},token);
    setData(r);setDone(true);setMessage('Submitted! Waiting for other players...');
  };

  if(!q&&!done)return <div className="surface surface-pad">Loading shared quiz...</div>;

  if(done&&data?.status!=='completed'){
    return <div className="page-stack"><section className="surface surface-pad">
      <span className="eyebrow">Time Quiz</span>
      <h2>Waiting for results</h2>
      <p>{message}</p>
      <div className="pill-row">{data.players?.map(p=><span className="pill" key={p.childId}>{p.name}: {p.status}</span>)}</div>
    </section></div>;
  }

  if(done&&data?.status==='completed'){
    const ranked=[...(data.players||[])].sort((a,b)=>(b.correctAnswers-a.correctAnswers)||((a.elapsedMs||0)-(b.elapsedMs||0)));
    const winner=data.players?.find(p=>p.status==='winner')||ranked[0];
    return <div className="page-stack"><section className="surface surface-pad">
      <span className="eyebrow">Time Quiz Results</span>
      <h2>🏆 {winner?.name} Won! (+10 bonus points)</h2>
      <div className="section-grid two" style={{marginTop:'1rem'}}>
        {ranked.map((p,idx)=>(
          <div key={p.childId} className={`option-card ${p.childId===winner?.childId?'selected':''}`}>
            <strong>#{idx+1} {p.name}{p.childId===winner?.childId?' 🏆':''}</strong>
            <p>Correct: {p.correctAnswers} / {data.questions?.length||0}</p>
            <p>Time: {((p.elapsedMs||0)/1000).toFixed(1)}s</p>
          </div>
        ))}
      </div>
      <h3 style={{marginTop:'1.5rem'}}>Your Answers</h3>
      <div className="page-stack">
        {myAnswers.map((a,idx)=>(
          <div key={idx} className="surface surface-pad" style={{borderLeft:a.isCorrect?'4px solid green':'4px solid red'}}>
            <p><strong>Q{idx+1}: {a.prompt}</strong></p>
            <p>{a.isCorrect?'✅':'❌'} Your answer: {a.yourAnswer}</p>
            {!a.isCorrect&&<p>✅ Correct answer: {a.correctAnswer}</p>}
          </div>
        ))}
      </div>
      <button className="btn btn-primary" style={{marginTop:'1.5rem'}} onClick={()=>nav('/friends-quiz')}>Back to Friends Quiz</button>
    </section></div>;
  }

  return <div className="page-stack"><section className="surface surface-pad">
    <span className="eyebrow">Time Quiz</span>
    <h2>{q?.prompt}</h2>
    <div className="section-grid two">
      {q.options.map(o=><button key={o} className={`option-card ${sel===o?'selected':''}`} onClick={()=>setSel(o)}>{o}</button>)}
    </div>
    <button className="btn btn-primary" style={{marginTop:'1rem'}} onClick={submit}>Next / Submit</button>
  </section></div>;
}