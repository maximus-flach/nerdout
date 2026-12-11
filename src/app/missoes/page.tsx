import { JourneyInMissions } from "@/components/NextAction";
import {Missions} from '@/components/Social';
export const metadata={title:'Missões · NerdOut',robots:{index:false,follow:false}};
export default function Page(){return <div className="space-y-8"><JourneyInMissions /><section aria-label="Missões em dupla"><Missions /></section></div>;}
