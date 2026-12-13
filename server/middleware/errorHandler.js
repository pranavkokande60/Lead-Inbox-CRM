export function notFound(_req,res){res.status(404).json({message:'Endpoint not found'});}
export function errorHandler(err,_req,res,_next){if(err.status===400)return res.status(400).json({message:'Invalid request body'});if(err.status===413)return res.status(413).json({message:'Request is too large'});console.error(err);res.status(500).json({message:'An unexpected server error occurred'});}
