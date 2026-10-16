import {LearningProvider} from '@/components/learning/provider';
import {SettingsScreen} from '@/components/settings/settings-screen';
import {loadLearningData} from '@/lib/learning/server';
export default async function Page(){const data=await loadLearningData(true);return <LearningProvider initial={data}><SettingsScreen view="inbox"/></LearningProvider>}
