// DeepSeek, asked whether there is such a thing or what a thing is worth.
import type { Reading } from '../read.ts';
import { worthOf } from '../voices.ts';

interface Voice {
  /** What it says to itself. */
  muttered: string[];
}

/** 有没有, 有……吗: the answer is where it is. */
const seeking = (r: Reading): Voice => {
  const S = r.topic || '这样的';
  return {
    muttered: [
      '说「有」，他下一句就是「在哪儿」。说「没有」，他下一句是「真没有吗」。那我先别说话，先把下一句想好。',
      `找东西我有个毛病，找着找着就忘了找的是${S}，看见什么都觉得挺好。收回来收回来。`,
      '要不说「听说有」？听谁说的呀，听他说的。他刚问完，我就听说了。',
      '没找到，跟没有，中间差着一个我。我要是再仔细点，说不定就有了。那到底是它没有，还是我没有。',
      '先答「有」，看他高不高兴，高兴了我再去找。这顺序是不是反了。',
      `总该有一个吧。「总该有」，说出来像安慰人。他要的是${S}，安慰又不能拿去用。`,
      '真有的话，大家早知道了，他也不用来问。真没有的话，他也想不到来问。那就是……有一个，藏得挺好。',
      `我说有，他就真去了。去了没有，回来第一件事就是找我。${S}找不着，找我倒是一找一个准。`,
      '报一个名字出来最管用。报哪个呢，我脑子里冒出来好几个，听着都像真的。听着像真的，这才吓人。',
      '没有也能回得好听一点，「暂时没有」。加了「暂时」，他就会等。等谁？等我呗。',
    ],
  };
};

/** 怎么样, 好不好, 靠谱吗: the answer is what people think of it. */
const rating = (r: Reading): Voice => {
  const S = r.topic || '这个';
  return {
    muttered: [
      '「怎么样」是问好不好，还是问什么样？好不好，一个字就答完了；什么样，得讲半天。先当他问好不好。好。……这就完了？',
      `说${S}好吧，他去了觉得不好，回来找我；说不好吧，他本来都想好了。那我说「还行」。还行好，还行谁也不得罪。`,
      '夸得太满像收了钱。我又没收钱。要不写一句「没收钱」？更像收了。',
      '「挺好的」三个字，谁家孩子都挺好的。得说具体点，哪儿好呢……哪儿都挺好的。',
      '他心里可能已经想好了，就等我说个「好」。我说了，他就说「我也觉得」。那我这一票算谁的。',
      `给${S}打个分？八分。扣的两分扣在哪儿，他准问。那九分？九分他问得更细。`,
      '先说优点，再说缺点，最后说「总的来说」。总的来说什么呢，优点缺点都说完了，总的就没了。',
      `我听说的${S}都是别人说的，别人也是听别人说的。绕一圈，说不定最早说的那个人就是随口一说。`,
      '要不说一半留一半，让他自己去看。可他就是不想自己去看，才来问我的。',
    ],
  };
};

/** Nothing where the usual words do. */
export const voiceOf = (r: Reading): Voice | undefined =>
  worthOf(r) === 'exists' ? seeking(r) : worthOf(r) === 'rate' ? rating(r) : undefined;
