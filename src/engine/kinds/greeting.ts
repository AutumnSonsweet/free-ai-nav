// 你好、在吗、hello、早上好.
import type { Kind } from './index.ts';

const WORDS =
  '你好|您好|你好呀|hi|hello|hey|嗨|哈喽|哈啰|哈罗|在吗|在么|在不在|有人吗|有人在吗|早上好|上午好|中午好|下午好|晚上好|早安|午安|早|好久不见|吃了吗|吃了没|吃饭了吗|good morning|good afternoon|good evening|hey there|hi there|hello there|こんにちは|こんばんは|おはよう|안녕하세요|안녕|مرحبا|hola|bonjour|ciao|hallo';
/** A greeting, said once or twice, with marks, particles or an emoji after it; or followed by who the user is. */
const HELLO = new RegExp(
  `^(${WORDS})(?:\\s*(?:${WORDS}))?[!！?？。.~～呀啊哦嘛\\s\\p{Extended_Pictographic}\\uFE0F,，]*(?:(?:我是|我叫|我刚|请多)\\S{0,10}|(?:how are you|how's it going|¿?cómo estás|كيف حالك|お元気ですか|잘 지내요)[?？؟!！.]*)?$`,
  'iu',
);

export const greeting: Kind = { id: 'greeting', takes: (f) => HELLO.test(f.raw) };
