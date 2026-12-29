import {playerName} from './player-names.mjs';
export function receiptData(s,{peerName,staffName}={}){
 const peer=playerName(peerName,'同行'),staff=playerName(staffName,'场务');
 const total=s.total, ratio=s.score/s.maxScore, hidden=s.ending==='happy',stars=ratio>=.8?5:ratio>=.6?4:ratio>=.4?3:ratio>=.2?2:1;
 const rank=hidden?'Happily Ever After':ratio>=1?'满分！炸场之王':ratio>=.8?'S 级 · 炸场级':ratio>=.6?'A 级 · 物理喜剧天才':ratio>=.4?'B 级 · 有点东西':ratio>=.2?'C 级 · 渐入佳境':'潜力股 · 下一场必炸';
 const title=hidden?'幸福快乐地讲下去。':s.ending==='knockout'?'战斗到最后一刻！':s.forced===total&&s.peerDone?'全场爆笑！':s.forced/total>=.6?'你战斗力惊人！':s.forced/total>=.3?'这波气场拉满！':'至少你上台了。';
 return {title,rank,stars:hidden?'':'★'.repeat(stars)+'☆'.repeat(5-stars),score:hidden?'':s.score+' / '+s.maxScore,ending:hidden?'隐藏结局':'今晚演出',rows:[['被迫笑声',s.forced+' / '+total],['真心笑声',s.found+' / '+s.genuineCount],['命中'+peer+'次数',(s.peerHitsTotal??0)+' 次'],['和'+peer+'改稿积分',s.peerDone?'+10':'+0'],[staff,s.staffWins+' 次 · +'+s.staffWins*15],...(s.score>s.maxScore?[['额外奖励','+'+(s.score-s.maxScore)]]:[])],message:hidden?'从此，他们幸福快乐地讲着只有彼此觉得好笑的段子。':'冷场了也没关系。稿子还能改，开放麦还有下一场。'};
}
