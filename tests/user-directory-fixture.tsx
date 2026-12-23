import { createRoot } from 'react-dom/client';
import { UserDirectory } from '../src/components/UserDirectory';
import { AdminApiError } from '../src/services/adminApi';
import '../src/index.css';
const sample = {uid:'sample-user-1',name:'Fictional customer with a very long name for layout testing',email:'sample-customer@example.invalid',created_at:'2026-12-01T08:00:00Z',last_sign_in_at:'2026-12-23T10:00:00Z',disabled:false,email_verified:true,plan:null};
const calls:string[]=[];
Object.assign(window,{directoryCalls:calls});
const client={
 async listUsers(cursor?:string){calls.push(cursor?'next':'list');return {users:[{...sample,...(cursor?{uid:'sample-user-2',name:'Second page',disabled:true}:{})}],next_cursor:cursor?null:'page2'}},
 async searchUsers(_kind:'email'|'uid',value:string){calls.push('search');if(value==='denied@example.invalid')throw new AdminApiError('Forbidden',403);return {users:value==='sample-customer@example.invalid'?[sample]:[],next_cursor:null}}
};
createRoot(document.getElementById('root')!).render(<UserDirectory client={client} onAuthorizationFailure={status=>{document.getElementById('root')!.textContent='Access denied '+status}}/>);
