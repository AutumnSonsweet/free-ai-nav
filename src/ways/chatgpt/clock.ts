// What the clock does to what ChatGPT has written.
import { hhmm, q, weekday } from '../../engine/text.ts';
import type { Kit, Step } from '../kit.ts';
import type { Reading, Want } from '../read.ts';
import { left } from './drafts.ts';

/** What the clock does to the draft. */
export function time(r: Reading, k: Kit, d: string): Step | undefined {
  const now = k.now();
  const h = now.getHours();
  const late = h >= 21 || h < 5;
  const t = k.hm();
  const { S, act } = r;
  const sent = hhmm(new Date(now.getTime() - k.secs() * 1000));
  const by: Partial<Record<Want, string[]>> = {
    should: [
      `现在是 ${t}，今天还剩 ${left(now)}。就算现在给出答案，他也要明天才能动手。到了明天，他可能已经自己定了，那我该写的就是另一句话。`,
      `${t}。${late ? '晚上想出来的主意，早上起来常常就变了' : '白天问的，晚上可能又会想一遍'}。回答要不要注明是几点写的，我先空着。`,
      `他是 ${sent} 问的，现在 ${t}。这点时间里他要是已经${act}了，这个回答就来晚了；要是还在等，说明他不急。`,
    ],
    how: [
      `现在是${weekday(now)} ${t}。他看完回答，是马上去做，还是先收藏。收藏的话，写得再短也是明天的事。`,
      `${t}，${late ? '很多要找人、要出门的步骤，现在做不了。能做的只剩下想一想，而他已经想过了' : '要是今天就开始，第一步还来得及。回答里没有写今天，我得补一个日子'}。`,
    ],
    pick: [
      `现在是 ${t}。${late ? `这个时候还在挑${r.it}，多半今天就想定下来。` : '离晚上还早，他有时间慢慢挑。'}我每多想一分钟，留给他挑的时间就少一分钟。`,
      `${sent} 问的，到现在 ${k.secs()} 秒。这点时间他自己也能想出一两样，说不定已经想好了，只是没有告诉我。`,
      `${t}，${late ? '店多半要关门了' : '店应该还开着'}。推荐得再好，也要看他今天去不去得了，这个条件我一直没有算进去。`,
    ],
    versus: [
      `现在是 ${t}，他还在${r.a}和${r.b}之间没有定。能拖到这个时候，说明两边差得不多，那我说哪边，分量就更重了。`,
      `${sent} 他问出这句话的时候，心里大概是一半一半。过了 ${k.secs()} 秒，那个比例可能已经变了，而我还在按原来的算。`,
    ],
    tell: [
      `他说这句话的时候是 ${sent}。${late ? '一天快过完了才说，可能已经在心里放了一天。' : '这一天还没有过完，后面可能还有变化。'}回答要能放到明天早上还合适。`,
      `从 ${sent} 到 ${t}，他已经等了 ${k.secs()} 秒。等得越久，回一句短的越说不过去；回一句长的，又像是在为等这么久找理由。`,
      `现在 ${t}，${late ? '他可能已经准备睡了' : '他可能正在忙别的'}。一条消息来得不是时候，写得再好也会先被划掉。`,
    ],
  };
  const text = k.fresh(
    'time',
    by[r.want] ?? [
      `现在是${weekday(now)} ${t}。${late ? `这个钟点还在想${S}，多半不是为了工作，回答不用那么正式。可是${q(d)}已经是我能写出来的最随便的样子了。` : `这个钟点问${S}，也许马上要用。${q(d)}能不能直接拿去用，我不确定。`}`,
      `现在是 ${t}。查到的资料都是以前写的，${S}从那时到现在有没有变，资料里不会写。回答里要不要加上今天的日期，先记一笔。`,
      `${sent} 的问题，${t} 还没有发出去。再核对一遍就发。核对的时候又看了一眼${q(d)}，觉得还是应该再核对一遍。`,
      `${t}。${late ? '再过几个小时就是明天，' : '今天还剩一多半，'}${S}倒是不会变，会变的是他还想不想知道。`,
    ],
  );
  return text === undefined
    ? undefined
    : { title: '核对时间', text, from: '现在的时间，和上一版回答' };
}
