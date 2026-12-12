import type { Session } from '../server/app';

// Private alerts concern shared activity, never the act of composing a draft.
export const privateAlertEvents = new Set([
  'session-created','stop','restart','pause','resume','reflection','checkin','aftercare','message',
  'propose','proposal-decide','whisper','evening-close','auction','auction-bid','extend','wheel-spin',
  'reward','reward-request','reward-decision','wish-add','wish-remove','wish-price','wish-request','wish-decision',
  'quick','her-night','evening-run','deliver','mission-delivered','ack','refuse','complete','review','adjust','replace','reveal','rate',
]);

export function newPartnerUpdates(sessions:Pick<Session,'inbox'|'history'>[],userId:string,seen:Set<string>|null,privateMode=false) {
 const next=new Set<string>();let latest:Session['inbox'][number]|undefined;
 for(const session of sessions)for(const notice of session.inbox){
  next.add(notice.id);
  if(privateMode&&!privateAlertEvents.has(notice.event))continue;
  if(seen&&!seen.has(notice.id)&&(!latest||notice.at>=latest.at)&&session.history.some(event=>event.at===notice.at&&event.event===notice.event&&event.by!==userId))latest=notice;
 }
 return {next,hasUpdate:!!latest,latest};
}
