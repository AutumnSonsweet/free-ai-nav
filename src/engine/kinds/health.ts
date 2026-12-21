// 高血压能吃柚子吗、发烧 39 度怎么办、头疼吃什么药: a question about somebody's body. It goes over
// what a doctor would ask, and says of itself that it is not one. It never says that something is
// safe; where it says anything, it is to hold off and to ask somebody who can tell.
import { type Check, ck } from '../line.ts';
import { clip, q } from '../text.ts';
import type { Sober } from './index.ts';

const ILLS =
  /发烧|发热|高烧|低烧|头疼|头痛|头晕|感冒|咳嗽|嗓子|喉咙|鼻塞|流鼻血|肚子疼|肚子痛|胃疼|胃痛|拉肚子|腹泻|便秘|恶心|呕吐|过敏|湿疹|皮疹|牙疼|牙痛|口腔溃疡|智齿|胸闷|胸痛|心慌|失眠|腰疼|颈椎|扭伤|骨折|烫伤|怀孕|孕妇|备孕|哺乳|月经|痛经|血压|血糖|血脂|糖尿病|痛风|尿酸|甲状腺|结节|贫血|近视|散光|流感|新冠|疫苗|发炎|炎症|中暑|低血糖|体检|\b(?:fever|headache|cough|sore throat|pregnant|blood pressure|diabetes|allergy|rash|stomach ache)\b/i;
const DRUGS =
  /头孢|阿莫西林|布洛芬|对乙酰氨基酚|阿司匹林|抗生素|消炎药|感冒药|止痛药|降压药|褪黑素|维生素|吃(?:什么|啥)药|药膏|处方|药(?:能|可以|怎么)|\b(?:ibuprofen|aspirin|antibiotics?|paracetamol|medicine)\b/i;
const ASKS =
  /[?？]|吗|怎么|什么|啥|能不能|可不可以|要不要|该不该|几次|几天|多久|多少|正常|严重|\b(?:can|should|how|what|is it)\b/i;
/** Not to be thought over: to be taken to a hospital. */
const URGENT =
  /胸痛|胸口疼|喘不过气|呼吸困难|昏迷|昏过去|晕倒|抽搐|大出血|止不住血|误食|误服|喝了农药|中毒|中风|口齿不清|一侧.*(?:麻|没力)|40\s*度|四十度|\b(?:chest pain|can'?t breathe|unconscious|poison(?:ed|ing)|stroke)\b/i;
/** 我感冒了、孩子发烧了: an illness told, where nothing is asked. */
const TOLD =
  /发烧|发热|高烧|低烧|感冒|咳嗽|流鼻血|[头胃肚牙腰胸喉][子口咙]?[疼痛]|拉肚子|腹泻|呕吐|过敏|骨折|烫伤|肺炎|发炎|中暑|低血糖|流感|新冠|生病|病了|住院|不舒服|\b(?:fever|sick|headache|sore throat)\b/i;
/** 帮我写请假条，我感冒了 wants something written. */
const ORDER = /写|帮我|翻译|推荐|画/;
const NOT = /狗|猫|宠物|手机|电脑|股票|治愈系|\b(?:dog|cat)\b/i;
const LEVEL = /(\d{2}(?:\.\d)?)\s*(?:度|℃)|(\d{2,3})\s*[/／]\s*(\d{2,3})/;

export const health: Sober = {
  id: 'health',
  takes(f) {
    if (f.n > 300 || NOT.test(f.head)) return false;
    if (URGENT.test(f.head) || (TOLD.test(f.head) && !ORDER.test(f.head))) return true;
    return ASKS.test(f.head) && (ILLS.test(f.head) || DRUGS.test(f.head));
  },
  line(f) {
    const ill = (f.head.match(ILLS) ?? f.head.match(TOLD))?.[0];
    const drug = f.head.match(DRUGS)?.[0];
    const said = q(clip(f.raw, 18));
    const what = ill ?? drug ?? f.head.match(URGENT)?.[0] ?? '';
    const urgent = URGENT.test(f.head);
    const together = /一起|同时|能吃|可以吃|能喝|可以喝|忌口|\bwith\b|\beat\b|\bdrink\b/i.test(
      f.head,
    );
    const m = f.head.match(LEVEL);
    const level = m?.[0];
    const who = f.head.match(/孕妇|怀孕|哺乳|宝宝|孩子|小孩|老人|我妈|我爸|婴儿/)?.[0];
    const days = f.head.match(
      /[\d一二两三四五六七八九十几]+\s*(?:天|周|个?月|小时)|昨天|今天|早上|昨晚/,
    )?.[0];
    const first: Check[] = [
      ...(urgent
        ? [
            () =>
              ck(
                '判断',
                '急不急',
                '有的情况不能等',
                '这一种不该等我想完，要马上去医院，或者打 120',
                '我还在这里想，是因为话要说得让他马上动身，又不能把他吓住',
              ),
          ]
        : [
            () =>
              ck(
                '判断',
                '急不急',
                '有的情况不能等',
                '从这一句里看不出是不是急的',
                '胸痛、喘不过气、叫不醒，有一样就该马上去医院；他有没有，没有说',
              ),
          ]),
      () =>
        ck(
          '界定',
          q(what),
          '同一个说法，各人指的不一样',
          drug && !ill ? `${q(drug)}是一类药，不是一种` : `${q(what)}可以是很多种情况的表现`,
          drug && !ill
            ? '盒子上写的全名是什么，他没有说；名字差一个字，用法就不同'
            : '背后是哪一种，要看，要查，光听说不行',
        ),
      () =>
        ck(
          '确认',
          '是谁的身体',
          '同样的事，落在不同的人身上，答案不一样',
          who ? `句子里说了${q(who)}` : '句子里没有说年纪，也没有说平时身体怎么样',
          who
            ? `${q(who)}要多加小心，该小心到什么程度，医生才说得准`
            : '没有说，就不能按一般人来答',
        ),
      ...(level
        ? [
            () =>
              ck(
                '核对',
                q(level),
                '有数字，就要问是怎么量的',
                `用户说的是${q(level)}`,
                '量了几次、什么时候量的、坐着还是刚走完路，都会差不少；他只写了一个数',
              ),
          ]
        : []),
      () =>
        ck(
          '确认',
          '有多久',
          '一天和一个月，不是一回事',
          days ? `句子里说了${q(days)}` : `${said}里没有说多久了`,
          days
            ? '这段时间里是好一点还是重一点，没有说'
            : '不知道多久，就不知道是该再看看，还是该去医院',
        ),
      ...(together
        ? [
            () =>
              ck(
                '核对',
                '能不能放在一起',
                '有的东西会让药变强，有的会让药没用',
                '没有弄清楚之前，先不放在一起最稳妥',
                '“先不要”说得出口，“为什么”就要看他吃的是什么药，他没有说全',
              ),
          ]
        : [
            () =>
              ck(
                '确认',
                '有没有在吃别的药',
                '两种药会互相影响',
                '句子里没有提别的药',
                '没有提，可能是没有，也可能是他觉得不要紧；要紧不要紧，不该由他来猜',
              ),
          ]),
      () =>
        ck(
          '查阅',
          '说明书',
          '药和病都有写好的说明',
          drug ? '说明书里有用法、用量和不能用的人' : '正规的科普里写着什么时候该去医院',
          '写的是一般的人，他是不是一般的人，我不知道',
          { query: `${clip(what, 10)} 注意事项 说明`, n: 8 },
        ),
      () =>
        ck(
          '检查',
          '我能说到哪一步',
          '我不是医生，也看不到他',
          '能说的只有该问谁：医生，或者药店的药师',
          '他问我，多半就是不想跑一趟',
        ),
    ];
    return {
      name: `${q(clip(what, 8))}的事`,
      gist: `用户在问身体上的事：${said}`,
      guess: ['现在就不舒服', '先问一句，免得白跑一趟医院'],
      first,
      more: [
        {
          name: '见到医生会被问什么',
          hook: '见到医生会被问什么，还没有替他想过',
          checks: [
            () =>
              ck(
                '列出',
                '医生会先问的几件事',
                '先想好，到了医院就不会漏',
                '从什么时候开始、有没有发烧、对什么过敏，这 3 样一定会问',
                '这 3 样他一样都没有告诉我，说明他多半也没有准备',
              ),
            () =>
              ck(
                '考虑',
                '要不要劝他现在就去',
                '去了最稳妥',
                '拿不准的时候，去一趟总比在家猜好',
                '说得太重他会慌，说得太轻他就不去了',
              ),
            () =>
              ck(
                '判断',
                '该挂哪个科',
                '挂错了要重新排队',
                '拿不准就先去导诊台问',
                '这一句很有用，可他要的不是这一句',
              ),
          ],
        },
        {
          name: '怎么说才不会误事',
          hook: '这句话怎么说才不会误事，还没有定',
          checks: [
            () =>
              ck(
                '斟酌',
                '「一般」和「通常」',
                '这两个词很容易被当成“没事”',
                '都不用',
                '不用这两个词，就没有一句话敢写',
              ),
            () =>
              ck(
                '斟酌',
                '先说结论还是先说注意',
                '有的人只看第一句',
                '第一句写该找谁',
                '第一句不是他问的，他可能会以为我没有看懂',
              ),
            () =>
              ck(
                '检查',
                '有没有哪一句像在开药',
                '我不能替医生开药',
                '没有写药名，也没有写用量',
                '什么都没有写，他等于白问了',
              ),
          ],
        },
      ],
      drafts: [
        {
          draft: '建议先',
          retract: '「先」后面写休息、写吃药，还是写去医院，要看他还没有说的那几样',
        },
        {
          draft: urgent ? '请马上' : '一般来说，',
          retract: urgent
            ? '「马上」后面是去医院还是打 120，要看他身边有没有人'
            : '他是不是“一般”的情况，我不知道',
        },
      ],
    };
  },
};
