import{a as e,n as t}from"./rolldown-runtime-Dxh6kD9_.js";import{M as n}from"./iframe-DHIOSrp-.js";import{t as r}from"./jsx-runtime-DclU3Yl9.js";import{n as i,t as a}from"./DayListItem-DVet3ghW.js";function o({days:e,day:t,setDay:n}){return(0,s.jsx)(`ul`,{className:`day-list`,children:e.map(e=>(0,s.jsx)(a,{...e,selected:(e.date||e.name)===t,setDay:n},e.date||e.id||e.name))})}var s;function c(){return(c=t((()=>{n(),i(),s=r()})))()}var l,u,d,f,p,m;function h(){return(h=t((()=>{l=e(n(),1),c(),u=r(),d=[{name:`Monday`,dateNumber:16,spots:7},{name:`Tuesday`,dateNumber:17,spots:1},{name:`Wednesday`,dateNumber:18,spots:0}],f={id:`scheduler-week-navigation`,title:`Components/Interview Scheduler/Week Navigation`,component:o},p=()=>{let[e,t]=(0,l.useState)(`Monday`);return(0,u.jsx)(`div`,{className:`sidebar`,style:{maxWidth:300},children:(0,u.jsx)(o,{day:e,setDay:t,days:d})})},m=[`ChooseADay`],p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`() => {
  const [day, setDay] = useState('Monday');
  return (
    <div className="sidebar" style={{ maxWidth: 300 }}>
      <DayList day={day} setDay={setDay} days={sampleDays} />
    </div>
  );
}`,...p.parameters?.docs?.source}}}})))()}h();export{p as ChooseADay,m as __namedExportsOrder,f as default};