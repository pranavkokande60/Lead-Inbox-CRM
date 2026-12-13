// Lightweight in-memory rate limiter. Use a shared store (e.g. Redis) for multi-instance production.
export function rateLimit({windowMs=15*60*1000,max=10,message='Too many requests. Please try again later.',skipSuccessful=false}={}) {
 const hits=new Map();
 return (req,res,next)=>{
  const now=Date.now(),key=req.ip||req.socket?.remoteAddress||'unknown';
  let entry=hits.get(key);
  if(!entry||entry.resetAt<=now){entry={count:0,resetAt:now+windowMs};hits.set(key,entry);}
  entry.count++;
  if(skipSuccessful)res.on('finish',()=>{if(res.statusCode<400)entry.count--;});
  res.setHeader('RateLimit-Limit',String(max));
  res.setHeader('RateLimit-Remaining',String(Math.max(0,max-entry.count)));
  if(entry.count>max){res.setHeader('Retry-After',String(Math.ceil((entry.resetAt-now)/1000)));return res.status(429).json({message});}
  if(hits.size>5000){for(const [k,v] of hits)if(v.resetAt<=now)hits.delete(k);}
  next();
 };
}
