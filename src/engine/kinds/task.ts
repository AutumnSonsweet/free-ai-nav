// 帮我订一张去上海的机票、打开空调: asked to do something out in the world.
import type { Kind } from './index.ts';

const DO =
  '预订|预定|订|定|点|叫|买|预约|约|挂|充|转|打印|发|取消|取|抢|搜一下|搜索|搜|查一下|查查|查下|查|打开|关掉|关上|关|播放|放|拨|打';
const ASKED = new RegExp(`(?:帮我|帮忙|给我|替我|麻烦|请)(?:把\\S{1,12}?)?(${DO})`);
const BARE =
  /^(?:(?:明|今|后)?[天晚早]?)(打开|关掉|关上|关(?!于|系|心|注|键|联|公)|播放|[放唱]一?首|订|定|叫|打电话|点)(?!击)|^给(?!\S*(?:怎么|如何))\S{1,8}?(发|打|转)(?!\S*(?:怎么|如何))|^把\S{1,12}?(发给|转成|转给|打印)/;
const EN = /^(?:please\s+)?(book|order|buy|call|send|play|turn (?:on|off)|open)\b/i;

export const task: Kind = {
  id: 'task',
  takes: (f) =>
    f.n <= 60 &&
    [ASKED, BARE, EN].some((re) => re.test(f.head)) &&
    !/^帮我(写|想|起|翻|看|讲|算|改|总结|润色)/.test(f.head),
};
