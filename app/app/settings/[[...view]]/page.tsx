import {notFound} from 'next/navigation';
import {LearningProvider} from '@/components/learning/provider';
import {SettingsScreen,type SettingsView} from '@/components/settings/settings-screen';
import {loadLearningConnections} from '@/lib/integrations/server';
import {loadLearningData} from '@/lib/learning/server';
export default async function Page({params}:{params:Promise<{view?:string[]}>}){const {view=[]}=await params;const value=(view[0]??'preferences') as SettingsView;if(view.length>1||!['preferences','notifications','account','change-password','help','connections'].includes(value))notFound();const data=await loadLearningData(true);const connections=value==='connections'&&data.account_id?await loadLearningConnections(data.account_id):undefined;return <LearningProvider initial={data}><SettingsScreen view={value} connections={connections}/></LearningProvider>}
