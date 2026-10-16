'use client';
import { useState } from 'react';
import { useCommunity } from './provider';
import styles from './helpful-button.module.css';
export function HelpfulButton({postId,resourceId,authorId,circleId}:{postId?:string;resourceId?:string;authorId?:string;circleId:string}){
 const {data,owner,mutate}=useCommunity();const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const mark=data.helpful?.find(m=>postId?m.post_id===postId:m.resource_id===resourceId),count=mark?.count??0;
 const own=authorId===owner;
 async function toggle(){setBusy(true);setError('');try{await mutate({action:'helpful',circle_id:circleId,post_id:postId??null,resource_id:resourceId??null,helpful:!mark?.marked});}catch(cause){setError(cause instanceof Error?cause.message:'Could not save Helpful.');}finally{setBusy(false);}}
 return <span className={styles.wrap}>{own?<span className={styles.own}>Helpful · {count}</span>:<button type="button" className={styles.button} aria-pressed={!!mark?.marked} disabled={busy} onClick={()=>void toggle()}>{busy?'Saving…':mark?.marked?'Marked helpful':'Helpful'} · {count}</button>}{error&&<span role="alert" className={styles.error}>{error}</span>}</span>;
}
