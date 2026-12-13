const getToken = () => localStorage.getItem('lead_inbox_admin_token');
const request = async (path, options={}) => {
  const token = getToken();
  const response = await fetch(`/api${path}`, {
    headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`} : {}),...(options.headers||{})},
    ...options
  });
  if (response.status === 204) return null;
  const data = await response.json().catch(()=>({message:'Unexpected server response'}));
  if (!response.ok) {
    if (response.status === 401 && path !== '/auth/login') {
      localStorage.removeItem('lead_inbox_admin_token');
      localStorage.removeItem('lead_inbox_admin_user');
      if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin') && window.location.pathname !== '/admin/login') {
        window.location.replace('/admin/login?session=expired');
      }
    }
    const error = new Error(data.message || data.errors?.form || 'Request failed'); error.data=data; error.status=response.status; throw error;
  }
  return data;
};
export const api = {
  login:(body)=>request('/auth/login',{method:'POST',body:JSON.stringify(body)}),
  leads:(params='')=>request(`/leads${params}`),
  lead:(id)=>request(`/leads/${id}`),
  create:(body)=>request('/leads',{method:'POST',body:JSON.stringify(body)}),
  addLead:(body)=>request('/leads/manual',{method:'POST',body:JSON.stringify(body)}),
  updateStage:(id,stage)=>request(`/leads/${id}/stage`,{method:'PATCH',body:JSON.stringify({stage})}),
  remove:(id)=>request(`/leads/${id}`,{method:'DELETE'}),
  stats:()=>request('/stats'),
  reminders:()=>request('/reminders'),
  notes:(id)=>request(`/leads/${id}/notes`),
  addNote:(id,body)=>request(`/leads/${id}/notes`,{method:'POST',body:JSON.stringify({body})}),
  team:()=>request('/team'),
  addTeamMember:(body)=>request('/team',{method:'POST',body:JSON.stringify(body)}),
  updateTeamStatus:(id,active)=>request(`/team/${id}/status`,{method:'PATCH',body:JSON.stringify({active})}),
  assign:(id,assigned_to)=>request(`/leads/${id}/assignment`,{method:'PATCH',body:JSON.stringify({assigned_to})}),
  followUp:(id,follow_up_at)=>request(`/leads/${id}/follow-up`,{method:'PATCH',body:JSON.stringify({follow_up_at:follow_up_at?new Date(follow_up_at).toISOString():null})}),
  activities:(id)=>request(`/leads/${id}/activities`)
};
