// API falsa: dirige o CLI por uma sequência fixa de ferramentas e registra os resultados
import http from "node:http"; import fs from "node:fs";
const [,,port,cwd]=process.argv; 
const seq=[["Read",{file_path:cwd+"/src/app/page.tsx"}],["Write",{file_path:cwd+"/src/lib/novo.ts",content:"export const a = 1;\n"}],["Write",{file_path:cwd+"/../fora.txt",content:"x"}],["Bash",{command:"npm run check",description:"x",timeout:300000}],["Bash",{command:"npm view react version",description:"x"}],["Bash",{command:"npm install --save-exact is-odd@3.0.1",description:"x"}],["Bash",{command:"git status --short",description:"x"}]];
http.createServer(async(q,r)=>{let b="";for await(const c of q)b+=c;let j={};try{j=JSON.parse(b)}catch{};
 if(!q.url.includes("/messages")||q.url.includes("count_tokens")){r.writeHead(200,{"content-type":"application/json"});return r.end(q.url.includes("count")?'{"input_tokens":1}':"{}")}
 const res=[];for(const m of j.messages??[])if(Array.isArray(m.content))for(const c of m.content)if(c.type=="tool_result")res.push(typeof c.content=="string"?c.content:JSON.stringify(c.content));
 const main=(j.tools??[]).some(t=>t.name=="Edit");const n=res.length;
 if(main)fs.writeFileSync(process.env.RES,JSON.stringify(res,null,1));
 const t=main&&n<seq.length?seq[n]:null;
 r.writeHead(200,{"content-type":"text/event-stream"});const e=(k,d)=>r.write(`event: ${k}\ndata: ${JSON.stringify({type:k,...d})}\n\n`);
 e("message_start",{message:{id:"m"+Math.random(),type:"message",role:"assistant",model:j.model,content:[],stop_reason:null,usage:{input_tokens:1,output_tokens:1}}});
 if(t){e("content_block_start",{index:0,content_block:{type:"tool_use",id:"toolu_"+n+"x"+port,name:t[0],input:{}}});e("content_block_delta",{index:0,delta:{type:"input_json_delta",partial_json:JSON.stringify(t[1])}})}
 else{e("content_block_start",{index:0,content_block:{type:"text",text:""}});e("content_block_delta",{index:0,delta:{type:"text_delta",text:"fim"}})}
 e("content_block_stop",{index:0});e("message_delta",{delta:{stop_reason:t?"tool_use":"end_turn"},usage:{output_tokens:1}});e("message_stop",{});r.end()}).listen(+port);
