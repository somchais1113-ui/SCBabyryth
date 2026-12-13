/* RC.41 Sleep Focus — local records only, no camera-derived sleep inference. */
(function(root){
'use strict';
function stamp(v){return typeof v==='string'&&v?Date.parse(v):NaN}
function bounds(now){const start=new Date(now);start.setHours(0,0,0,0);const end=new Date(start);end.setDate(end.getDate()+1);return [+start,+end]}
function union(spans){const sorted=spans.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);let total=0,last=null;for(const [a,b] of sorted){if(!last||a>last[1]){if(last)total+=last[1]-last[0];last=[a,b]}else last[1]=Math.max(last[1],b)}return total+(last?last[1]-last[0]:0)}
function model(logs,active,now=Date.now()){
 if(!Number.isFinite(now))throw Error('invalid clock');
 const [day,next]=bounds(now),spans=[];let count=0,latest=null;
 for(const l of Array.isArray(logs)?logs:[]){if(l?.type!=='sleep')continue;const a=stamp(l.at),b=stamp(l.end);if(!Number.isFinite(a)||!Number.isFinite(b)||b<=a||b>now)continue;if(latest===null||b>latest)latest=b;const lo=Math.max(day,a),hi=Math.min(next,b,now);if(hi>lo){spans.push([lo,hi]);count++}}
 const start=stamp(active?.at),running=!!active&&Number.isFinite(start)&&start<=now,invalid=!!active&&!running;
 const completed=union(spans);
 if(running&&now>Math.max(day,start))spans.push([Math.max(day,start),Math.min(next,now)]);
 const total=union(spans),elapsed=running?now-start:null;
 return {running,invalid,elapsed,total,completed,activeToday:total-completed,count,awakeSince:!active&&latest!==null?now-latest:null,start:running?start:null};
}
function format(ms){if(ms===null||!Number.isFinite(ms))return '—';const m=Math.max(0,Math.floor(ms/60000));return m>=60?Math.floor(m/60)+' ชม. '+m%60+' นาที':m+' นาที'}
const api={model,format,union};if(typeof module==='object'&&module.exports)module.exports=api;else root.rc41Sleep=Object.freeze(api);
})(typeof globalThis!=='undefined'?globalThis:this);
