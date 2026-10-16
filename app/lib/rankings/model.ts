import { z } from 'zod';
import { dayInZone, shiftDay } from '../learning';
import type { LearningData } from '../learning/model';
export const xpSummarySchema=z.object({since:z.string(),total:z.number(),modules:z.number(),daily_target:z.number(),contributions:z.number(),streak_bonus:z.number(),opted_in:z.boolean(),timezone:z.string(),session_xp:z.record(z.number()),legacy_xp:z.number()});
export type XPSummary=z.infer<typeof xpSummarySchema>;
export const standingsSchema=z.object({rows:z.array(z.object({id:z.string().uuid(),display_name:z.string(),xp:z.number(),rank:z.number()})),total_rows:z.number(),offset:z.number(),me:z.object({xp:z.number(),rank:z.number().nullable(),modules:z.number(),daily_target:z.number(),contributions:z.number(),streak_bonus:z.number()})});
export type Standings=z.infer<typeof standingsSchema>;
export const emptyStandings:Standings={rows:[],total_rows:0,offset:0,me:{xp:0,rank:null,modules:0,daily_target:0,contributions:0,streak_bonus:0}};
// Local preview only. Real accounts always receive the server's authoritative summary.
export function previewXP(data:LearningData):XPSummary {
 const result:XPSummary={since:'2026-10-15T00:00:00Z',total:0,modules:0,daily_target:0,contributions:0,streak_bonus:0,opted_in:false,timezone:data.profile.timezone,session_xp:{},legacy_xp:0};
 const byDay=new Map<string,typeof data.sessions>();
 for(const s of data.sessions.filter(s=>s.completed_at).sort((a,b)=>a.completed_at!.localeCompare(b.completed_at!)||a.id.localeCompare(b.id))){const day=dayInZone(data.profile.timezone,new Date(s.completed_at!));byDay.set(day,[...(byDay.get(day)??[]),s]);}
 const days=[...byDay.keys()].sort();let run=0,previous='',awarded=false;
 for(const day of days){const sessions=byDay.get(day)!;const selected=data.profile.preferred_study_days??[];const eligible=!selected.length||selected.includes((new Date(`${day}T12:00Z`).getUTCDay()+6)%7);let minutes=0,targetGiven=false;
  for(const s of sessions){minutes+=s.actual_minutes;if(eligible&&!targetGiven&&data.profile.daily_goal_minutes&&minutes>=data.profile.daily_goal_minutes){result.daily_target+=5;result.session_xp[s.id]=(result.session_xp[s.id]??0)+5;targetGiven=true;}}
  if(minutes>0){run=previous&&shiftDay(previous,1)===day?run+1:1;previous=day;if(run===5&&!awarded){awarded=true;if(eligible){result.streak_bonus=15;const s=sessions[0];result.session_xp[s.id]=(result.session_xp[s.id]??0)+15;}}}
 }
 result.total=result.daily_target+result.streak_bonus;return result;
}
export function learningXP(data:LearningData){return data.xp??previewXP(data);}
export function sessionXP(data:LearningData,id:string){return learningXP(data).session_xp[id]??0;}
