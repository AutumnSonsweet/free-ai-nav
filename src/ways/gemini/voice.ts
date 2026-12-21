// Gemini, asked whether there is such a thing or what a thing is worth.
import type { Reading } from '../read.ts';
import { worthOf } from '../voices.ts';

interface Voice {
  /** What it looks up, what that comes to, and what the sources do not agree on. */
  looked: (x: number, year: number) => [title: string, text: string, search?: string][];
  so: string;
  split: { of: string; ways: string[]; so: string };
}

/** 有没有, 有……吗: the answer is where it is. */
const seeking = (r: Reading): Voice => {
  const S = r.topic || '这样的';
  return {
    looked: (x, year) => [
      [
        '检索名录',
        `名录里符合条件的有 ${x} 条，其中 ${x - 1} 条写的是同一个电话。剩下那一条没有写电话，我把它列为重点。`,
        `${r.noun} 名录`,
      ],
      [
        '核对是否还在',
        `一份资料写着「有」，发布于 ${year} 年，之后没有更新。我先按「有过」登记，和「有」分开统计。`,
      ],
      [
        '查看同样在找的人',
        `找同一样东西的帖子有 ${x + 3} 条，每一条的最后一句都是「找到了吗」。问的人互相不认识，也没有人回答。`,
        `${r.noun} 哪里有`,
      ],
      [
        '核对「有」的标准',
        '广告里写的是「有」，评论里写的是「没有货」，两份资料是同一天的。我把时间精确到小时，再比一次。',
      ],
      [
        '扩大范围',
        `${S}没有直接的记录，我把范围放宽了一级，结果增加到 ${x * 40} 条，都不是用户要的。再收回来，又没有了。`,
      ],
    ],
    so: '目前可以确定的是，有人在找它。有人在找，说明它有过，或者应该有。',
    split: {
      of: '「有」的含义',
      ways: ['名录里登记过就算有', '有人见过就算有', '现在去能找到才算有'],
      so: '用户要的多半是第三种，资料里写的全是第一种。',
    },
  };
};

/** 怎么样, 好不好, 靠谱吗: the answer is what people think of it. */
const rating = (r: Reading): Voice => {
  const S = r.topic || '这个';
  return {
    looked: (x, year) => [
      [
        '统计评价的分布',
        `${S}的评价里，最高分和最低分都很多，中间的很少。中间的写得最具体，我按字数加权算了一次，结果和不加权一样。`,
        `${r.noun} 评价`,
      ],
      [
        '核对评价的时间',
        `说不好的评价集中在 ${year} 年的同一个星期一。那个星期一发生了什么，评价里没有写，我先把它单独列为一组。`,
      ],
      [
        '追踪改过的评价',
        `有 ${x} 个人先说好，后来改成了不好；另有 ${x} 个人改的方向相反。两边人数相等，我按没有改过处理。`,
      ],
      [
        '检查写评价的人',
        `把${S}夸得最详细的那篇，作者只发过这一篇。批评得最详细的那篇也是。两篇的排版一样，我把它们放在了同一行。`,
      ],
    ],
    so: '目前的结论是：说好的人多，说得清楚好在哪里的人少。',
    split: {
      of: '「好」的标准',
      ways: ['和最好的比', '和离得最近的比', '和自己原来想的比'],
      so: '用户没有说和谁比。我按三种标准各算了一遍，结论依次是一般、不错、还可以。',
    },
  };
};

/** Nothing where the usual words do. */
export const voiceOf = (r: Reading): Voice | undefined =>
  worthOf(r) === 'exists' ? seeking(r) : worthOf(r) === 'rate' ? rating(r) : undefined;
