export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const code = url.searchParams.get('code');
  if (!code) return new Response(JSON.stringify({error:'No sync code'}), {status:400, headers:{'Content-Type':'application/json','Access-Control-Allow-Origin':'*'}});
  const data = await context.env.GYM_KV.get(`sync_${code}`);
  return new Response(data || JSON.stringify({selected:[]}), {headers:{'Content-Type':'application/json','Access-Control-Allow-Origin':'*'}});
}

export async function onRequestPut(context) {
  const url = new URL(context.request.url);
  const code = url.searchParams.get('code');
  if (!code) return new Response(JSON.stringify({error:'No sync code'}), {status:400, headers:{'Content-Type':'application/json','Access-Control-Allow-Origin':'*'}});
  const body = await context.request.text();
  await context.env.GYM_KV.put(`sync_${code}`, body);
  return new Response(JSON.stringify({ok:true}), {headers:{'Content-Type':'application/json','Access-Control-Allow-Origin':'*'}});
}

export async function onRequestOptions() {
  return new Response(null, {headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,PUT,OPTIONS','Access-Control-Allow-Headers':'Content-Type'}});
}
