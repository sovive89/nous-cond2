// Inject AWS SDK v3 clients and command constructors at composition root.
// No credentials are accepted from the browser.
export function createAwsProviders({ses,sms,rekognition,commands,fromEmail,originationIdentity,configurationSet}) {
 const send=(client,command,input)=>client.send(new commands[command](input));
 
 return {
 email:{async send(address,code){
 if(!fromEmail)throw new Error('Email configuration missing');
 await send(ses,'SendEmailCommand',{FromEmailAddress:fromEmail,Destination:{ToAddresses:[address]},Content:{Simple:{Subject:{Data:'ÀtriØ — Código de confirmação',Charset:'UTF-8'},Body:{Text:{Data:'Seu código é '+code+'. Válido por 5 minutos. Não compartilhe.',Charset:'UTF-8'}}}}});
 }},
 sms:{async send(phone,code){
 if(!originationIdentity)throw new Error('SMS configuration missing');
 await send(sms,'SendTextMessageCommand',{DestinationPhoneNumber:phone,OriginationIdentity:originationIdentity,MessageBody:'Atrio: seu codigo e '+code+'. Valido por 5 minutos.',MessageType:'TRANSACTIONAL',...(configurationSet?{ConfigurationSetName:configurationSet}:{})});
 }},
 liveness:{async create(){
 const r=await send(rekognition,'CreateFaceLivenessSessionCommand',{Settings:{AuditImagesLimit:0}});
 if(!r.SessionId)throw new Error('Session unavailable');return r.SessionId;
 },async result(id){
 const r=await send(rekognition,'GetFaceLivenessSessionResultsCommand',{SessionId:id});
 return {status:r.Status,confidence:r.Confidence??null};
 }}
 };
}
