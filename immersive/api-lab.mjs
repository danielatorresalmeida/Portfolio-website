// Educational simulation, not the DevFlow Hub endpoint or actual security policy.
export const roles=['member','viewer','visitor','anonymous'];
export const locations={
 client:[-1.6,.72,.15],api:[0,1.35,-.65],service:[1.6,.72,.15],database:[0,.48,1.35]
};
const step=(node,en,pt)=>({node,label:[en,pt]});
export function requestPlan(role){
 if(!roles.includes(role))throw Error('Unknown scenario');
 const request=role==='viewer'?'PUT /api/projects/42':'GET /api/projects/42';
 const steps=[step('client','Client sends '+request,'Cliente envia '+request),step('api','API checks credentials','API verifica credenciais')];
 let status;
 if(role==='anonymous'){
  steps.push(step('api','No valid credentials · 401','Sem credenciais válidas · 401'));status=401;
 }else{
  steps.push(step('api','Check project permission','Verificar permissão no projeto'));
  if(role==='visitor'){steps.push(step('api','Project hidden or missing · 404','Projeto oculto ou inexistente · 404'));status=404}
  else if(role==='viewer'){steps.push(step('api','Read-only role cannot update · 403','Perfil de leitura não pode alterar · 403'));status=403}
  else{
   steps.push(step('service','Service handles authorised request','Serviço processa o pedido autorizado'),step('database','Read example project (business data)','Ler projeto de exemplo (dados de negócio)'),step('service','Return project to service','Devolver projeto ao serviço'),step('api','API prepares response','API prepara a resposta'));status=200;
  }
 }
 steps.push(step('client','Response received · '+status,'Resposta recebida · '+status));
 return {steps,status,body:status===200?{id:42,name:'Example project'}:{error:({401:'Unauthorized',403:'Forbidden',404:'Not Found'})[status]}};
}
export function frameAt(plan,elapsed,stepMs=850){
 const last=plan.steps.length-1,position=Math.max(0,elapsed)/stepMs,index=Math.min(last,Math.floor(position));
 return {index,progress:index===last?0:Math.min(1,position-index),finished:index===last};
}
