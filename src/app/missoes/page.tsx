import {PracticeHub} from '@/components/Practice';
import { MissionsBanner } from '@/components/PersonalMissions';
import { JourneyInMissions } from "@/components/NextAction";
import {Missions} from '@/components/Social';
export const metadata={title:'Missões · NerdOut',robots:{index:false,follow:false}};
export default function Page(){return <div className="space-y-8"><MissionsBanner /><section id="pessoais"><PracticeHub mode="missions" /></section><JourneyInMissions /><section aria-label="Missões em dupla"><Missions /></section></div>;}
