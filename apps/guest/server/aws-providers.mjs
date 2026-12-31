import {MAX_REFERENCE_JPEG_BYTES} from './liveness-reference.mjs';

// Inject AWS SDK v3 clients and command constructors at composition root.
// No credentials are accepted from the browser.
export function createAwsProviders({ses,rekognition,commands,fromEmail,configurationSet,livenessThreshold}) {
 if(!Number.isFinite(livenessThreshold)||livenessThreshold<=0||livenessThreshold>100)throw new Error('Invalid Face Liveness threshold');
 const send=(client,command,input)=>client.send(new commands[command](input));
 
 return {
 email:{async send(address,code){
 if(!fromEmail)throw new Error('Email configuration missing');
 await send(ses,'SendEmailCommand',{FromEmailAddress:fromEmail,...(configurationSet?{ConfigurationSetName:configurationSet}:{}),Destination:{ToAddresses:[address]},Content:{Simple:{Subject:{Data:'CøndouZ — Código de confirmação',Charset:'UTF-8'},Body:{Text:{Data:'Seu código é '+code+'. Válido por 5 minutos. Não compartilhe.',Charset:'UTF-8'}}}}});
 }},
 liveness:{async create(clientRequestToken){
 if(typeof clientRequestToken!=='string'||!clientRequestToken||clientRequestToken.length>64)throw new Error('Missing liveness idempotency token');
 const r=await send(rekognition,'CreateFaceLivenessSessionCommand',{ClientRequestToken:clientRequestToken,Settings:{AuditImagesLimit:0}});
 if(!r.SessionId)throw new Error('Session unavailable');return r.SessionId;
 },async result(id){
 const r=await send(rekognition,'GetFaceLivenessSessionResultsCommand',{SessionId:id});
 if(r.SessionId!==id)throw new Error('Mismatched liveness result');
 const confidence=Number.isFinite(r.Confidence)?r.Confidence:null;
 const approved=r.Status==='SUCCEEDED'&&confidence!==null&&confidence>=livenessThreshold;
 // Only direct Bytes from the trusted result. Never fetch an external S3 URL.
 const bytes=r.ReferenceImage?.Bytes;
 return {status:r.Status,confidence,approved,...(approved&&bytes instanceof Uint8Array&&bytes.length<=MAX_REFERENCE_JPEG_BYTES?{referenceImageBytes:bytes}:{})};
 }}
 };
}
