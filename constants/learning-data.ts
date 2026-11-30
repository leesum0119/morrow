export type Language = "english" | "chinese";
export type LevelId = "starter" | "beginner" | "intermediate" | "upper";

export const LANGUAGES: Language[] = ["english", "chinese"];
export const LEVELS: LevelId[] = ["starter", "beginner", "intermediate", "upper"];

export type Lesson = {
  id: string;
  language: Language;
  level: LevelId;
  category: string;
  title: string;
  subtitle: string;
  duration: string;
  accent: "purple" | "mint" | "yellow" | "coral";
  items: number;
};

export type Flashcard = {
  id: string;
  lessonId: string;
  language: Language;
  level: LevelId;
  category: string;
  phrase: string;
  meaning: string;
  pronunciation: string;
  example: string;
  note?: string;
};

export type TestQuestion = {
  id: string;
  language: Language;
  prompt: string;
  hint: string;
  options: string[];
  answer: number;
  level: LevelId;
};

export const languageMeta: Record<Language, { label: string; short: string; flag: string }> = {
  english: { label: "영어", short: "캠퍼스·일상 표현", flag: "🇺🇸" },
  chinese: { label: "중국어", short: "유학 생활 필수 표현", flag: "🇨🇳" },
};

export const levelMeta: Record<LevelId, { label: string; short: string; emoji: string }> = {
  starter: { label: "입문", short: "처음 시작", emoji: "🌱" },
  beginner: { label: "초급", short: "기초 다지기", emoji: "🧃" },
  intermediate: { label: "중급", short: "일상 대화", emoji: "🌿" },
  upper: { label: "중급 이상", short: "자연스럽게 말하기", emoji: "✨" },
};

export const lessons: Lesson[] = [
  { id: "en-starter-1", language: "english", level: "starter", category: "첫 만남", title: "Hello, nice to meet you!", subtitle: "처음 만났을 때 인사하기", duration: "5분", accent: "purple", items: 4 },
  { id: "zh-starter-1", language: "chinese", level: "starter", category: "첫 만남", title: "你好！认识你很高兴", subtitle: "니하오! 만나서 반가워요", duration: "5분", accent: "coral", items: 4 },
  { id: "en-beginner-1", language: "english", level: "beginner", category: "캠퍼스 생활", title: "Where is the library?", subtitle: "학교에서 길 묻기", duration: "7분", accent: "mint", items: 4 },
  { id: "zh-beginner-1", language: "chinese", level: "beginner", category: "캠퍼스 생활", title: "图书馆在哪里？", subtitle: "도서관은 어디에 있나요?", duration: "7분", accent: "yellow", items: 4 },
  { id: "en-intermediate-1", language: "english", level: "intermediate", category: "일상 대화", title: "Make yourself at home", subtitle: "자연스럽게 환영하기", duration: "9분", accent: "purple", items: 4 },
  { id: "zh-intermediate-1", language: "chinese", level: "intermediate", category: "일상 대화", title: "别客气，就当自己家", subtitle: "편하게 있으라고 말하기", duration: "9분", accent: "coral", items: 4 },
  { id: "en-upper-1", language: "english", level: "upper", category: "중급 이상 · 유학 생활", title: "Could you walk me through it?", subtitle: "설명을 부탁하고 의견 이어가기", duration: "12분", accent: "mint", items: 4 },
  { id: "zh-upper-1", language: "chinese", level: "upper", category: "중급 이상 · 유학 생활", title: "你能具体讲一下吗？", subtitle: "구체적인 설명을 자연스럽게 요청하기", duration: "12분", accent: "yellow", items: 4 },
];

export const flashcards: Flashcard[] = [
  // 영어 · 입문
  { id: "en-starter-1-c1", lessonId: "en-starter-1", language: "english", level: "starter", category: "첫 만남", phrase: "Hello, nice to meet you!", meaning: "안녕하세요, 만나서 반가워요!", pronunciation: "헬로우, 나이스 투 미트 유", example: "Hello, nice to meet you. I'm Sumin.", note: "처음 만났을 때 가장 먼저 쓰는 인사예요." },
  { id: "en-starter-1-c2", lessonId: "en-starter-1", language: "english", level: "starter", category: "첫 만남", phrase: "What's your name?", meaning: "이름이 뭐예요?", pronunciation: "왓츠 유어 네임", example: "I'm Mina. What's your name?" },
  { id: "en-starter-1-c3", lessonId: "en-starter-1", language: "english", level: "starter", category: "첫 만남", phrase: "How are you?", meaning: "어떻게 지내요?", pronunciation: "하우 아 유", example: "Hi Mina, how are you?", note: "가볍게 안부를 물을 때 써요." },
  { id: "en-starter-1-c4", lessonId: "en-starter-1", language: "english", level: "starter", category: "첫 만남", phrase: "See you tomorrow!", meaning: "내일 봐요!", pronunciation: "씨 유 투모로우", example: "See you tomorrow at school!" },
  // 영어 · 초급
  { id: "en-beginner-1-c1", lessonId: "en-beginner-1", language: "english", level: "beginner", category: "캠퍼스 생활", phrase: "Where is the library?", meaning: "도서관이 어디예요?", pronunciation: "웨어 이즈 더 라이브러리", example: "Excuse me, where is the library?" },
  { id: "en-beginner-1-c2", lessonId: "en-beginner-1", language: "english", level: "beginner", category: "캠퍼스 생활", phrase: "How do I get to the cafeteria?", meaning: "식당에 어떻게 가요?", pronunciation: "하우 두 아이 겟 투 더 카페테리아", example: "Sorry, how do I get to the cafeteria?" },
  { id: "en-beginner-1-c3", lessonId: "en-beginner-1", language: "english", level: "beginner", category: "캠퍼스 생활", phrase: "It's on the second floor.", meaning: "2층에 있어요.", pronunciation: "잇츠 온 더 세컨드 플로어", example: "The library? It's on the second floor." },
  { id: "en-beginner-1-c4", lessonId: "en-beginner-1", language: "english", level: "beginner", category: "캠퍼스 생활", phrase: "Thank you for your help.", meaning: "도와주셔서 고마워요.", pronunciation: "땡큐 포 유어 헬프", example: "Thank you for your help. Have a nice day!" },
  // 영어 · 중급
  { id: "en-intermediate-1-c1", lessonId: "en-intermediate-1", language: "english", level: "intermediate", category: "일상 대화", phrase: "Make yourself at home.", meaning: "편하게 있어요.", pronunciation: "메익 유어셀프 앳 홈", example: "Come in, make yourself at home.", note: "집에 손님을 들일 때 자주 써요." },
  { id: "en-intermediate-1-c2", lessonId: "en-intermediate-1", language: "english", level: "intermediate", category: "일상 대화", phrase: "That makes sense.", meaning: "그렇군요, 이해돼요.", pronunciation: "댓 메익스 센스", example: "Thanks for explaining. That makes sense now." },
  { id: "en-intermediate-1-c3", lessonId: "en-intermediate-1", language: "english", level: "intermediate", category: "일상 대화", phrase: "Do you mind if I open the window?", meaning: "창문 열어도 될까요?", pronunciation: "두 유 마인드 이프 아이 오픈 더 윈도우", example: "It's a bit warm. Do you mind if I open the window?" },
  { id: "en-intermediate-1-c4", lessonId: "en-intermediate-1", language: "english", level: "intermediate", category: "일상 대화", phrase: "I'm not sure yet, but I'll let you know.", meaning: "아직 모르겠어요, 알려줄게요.", pronunciation: "아임 낫 슈어 옛, 벗 아일 렛 유 노우", example: "I'm not sure yet, but I'll let you know by tonight." },
  // 영어 · 중급 이상
  { id: "en-upper-1-c1", lessonId: "en-upper-1", language: "english", level: "upper", category: "중급 이상", phrase: "Could you walk me through it?", meaning: "처음부터 차근차근 설명해 줄래요?", pronunciation: "쿠드 유 워크 미 쓰루 잇", example: "I'm new to this process. Could you walk me through it?", note: "업무·수업에서 정중하게 설명을 부탁할 때" },
  { id: "en-upper-1-c2", lessonId: "en-upper-1", language: "english", level: "upper", category: "중급 이상", phrase: "I see your point, but I'd look at it differently.", meaning: "무슨 말인지 알겠어요, 그런데 저는 다르게 봐요.", pronunciation: "아이 씨 유어 포인트, 벗 아이드 룩 앳 잇 디퍼런틀리", example: "I see your point, but I'd look at it differently." },
  { id: "en-upper-1-c3", lessonId: "en-upper-1", language: "english", level: "upper", category: "중급 이상", phrase: "Let me get back to you on that.", meaning: "그건 확인하고 다시 알려드릴게요.", pronunciation: "렛 미 겟 백 투 유 온 댓", example: "Good question. Let me get back to you on that." },
  { id: "en-upper-1-c4", lessonId: "en-upper-1", language: "english", level: "upper", category: "중급 이상", phrase: "That's exactly what I was trying to say.", meaning: "그게 바로 제가 하려던 말이에요.", pronunciation: "댓츠 이그잭틀리 왓 아이 워즈 트라잉 투 세이", example: "Yes, that's exactly what I was trying to say." },
  // 중국어 · 입문
  { id: "zh-starter-1-c1", lessonId: "zh-starter-1", language: "chinese", level: "starter", category: "첫 만남", phrase: "你好！认识你很高兴。", meaning: "안녕하세요! 만나서 반가워요.", pronunciation: "Nǐ hǎo! Rènshi nǐ hěn gāoxìng.", example: "你好！认识你很高兴，我叫秀敏。", note: "처음 만났을 때 쓰는 기본 인사예요." },
  { id: "zh-starter-1-c2", lessonId: "zh-starter-1", language: "chinese", level: "starter", category: "첫 만남", phrase: "你叫什么名字？", meaning: "이름이 뭐예요?", pronunciation: "Nǐ jiào shénme míngzi?", example: "你好，你叫什么名字？" },
  { id: "zh-starter-1-c3", lessonId: "zh-starter-1", language: "chinese", level: "starter", category: "첫 만남", phrase: "最近怎么样？", meaning: "요즘 어떻게 지내요?", pronunciation: "Zuìjìn zěnmeyàng?", example: "好久不见，最近怎么样？" },
  { id: "zh-starter-1-c4", lessonId: "zh-starter-1", language: "chinese", level: "starter", category: "첫 만남", phrase: "谢谢，再见！", meaning: "고마워요, 안녕!", pronunciation: "Xièxie, zàijiàn!", example: "今天很高兴，谢谢，再见！" },
  // 중국어 · 초급
  { id: "zh-beginner-1-c1", lessonId: "zh-beginner-1", language: "chinese", level: "beginner", category: "캠퍼스 생활", phrase: "图书馆在哪里？", meaning: "도서관이 어디예요?", pronunciation: "Túshūguǎn zài nǎlǐ?", example: "不好意思，图书馆在哪里？" },
  { id: "zh-beginner-1-c2", lessonId: "zh-beginner-1", language: "chinese", level: "beginner", category: "캠퍼스 생활", phrase: "请问，食堂怎么走？", meaning: "실례합니다, 식당에 어떻게 가요?", pronunciation: "Qǐngwèn, shítáng zěnme zǒu?", example: "请问，食堂怎么走？我找不到。" },
  { id: "zh-beginner-1-c3", lessonId: "zh-beginner-1", language: "chinese", level: "beginner", category: "캠퍼스 생활", phrase: "在二楼。", meaning: "2층에 있어요.", pronunciation: "Zài èr lóu.", example: "图书馆在二楼。" },
  { id: "zh-beginner-1-c4", lessonId: "zh-beginner-1", language: "chinese", level: "beginner", category: "캠퍼스 생활", phrase: "谢谢你的帮助。", meaning: "도와주셔서 고마워요.", pronunciation: "Xièxie nǐ de bāngzhù.", example: "谢谢你的帮助，再见！" },
  // 중국어 · 중급
  { id: "zh-intermediate-1-c1", lessonId: "zh-intermediate-1", language: "chinese", level: "intermediate", category: "일상 대화", phrase: "别客气，就当自己家。", meaning: "사양하지 말고 편하게 있어요.", pronunciation: "Bié kèqi, jiù dāng zìjǐ jiā.", example: "快进来，别客气，就当自己家。", note: "집에 손님을 들일 때 자주 써요." },
  { id: "zh-intermediate-1-c2", lessonId: "zh-intermediate-1", language: "chinese", level: "intermediate", category: "일상 대화", phrase: "原来如此。", meaning: "아, 그렇군요.", pronunciation: "Yuánlái rúcǐ.", example: "原来如此，我明白了。" },
  { id: "zh-intermediate-1-c3", lessonId: "zh-intermediate-1", language: "chinese", level: "intermediate", category: "일상 대화", phrase: "我可以开窗吗？", meaning: "창문 열어도 될까요?", pronunciation: "Wǒ kěyǐ kāi chuāng ma?", example: "有点热，我可以开窗吗？" },
  { id: "zh-intermediate-1-c4", lessonId: "zh-intermediate-1", language: "chinese", level: "intermediate", category: "일상 대화", phrase: "我再想想，之后再告诉你。", meaning: "좀 더 생각해 보고 나중에 알려줄게요.", pronunciation: "Wǒ zài xiǎngxiang, zhīhòu zài gàosu nǐ.", example: "这个我再想想，之后再告诉你。" },
  // 중국어 · 중급 이상
  { id: "zh-upper-1-c1", lessonId: "zh-upper-1", language: "chinese", level: "upper", category: "중급 이상", phrase: "你能具体讲一下吗？", meaning: "구체적으로 설명해 줄 수 있나요?", pronunciation: "Nǐ néng jùtǐ jiǎng yíxià ma?", example: "这个步骤我不太明白，你能具体讲一下吗？", note: "부드럽게 추가 설명을 요청할 때" },
  { id: "zh-upper-1-c2", lessonId: "zh-upper-1", language: "chinese", level: "upper", category: "중급 이상", phrase: "我明白你的意思，不过我的看法不太一样。", meaning: "무슨 말인지 알겠어요, 그런데 제 생각은 조금 달라요.", pronunciation: "Wǒ míngbai nǐ de yìsi, búguò wǒ de kànfǎ bú tài yíyàng.", example: "我明白你的意思，不过我的看法不太一样。" },
  { id: "zh-upper-1-c3", lessonId: "zh-upper-1", language: "chinese", level: "upper", category: "중급 이상", phrase: "这个我确认一下再回复你。", meaning: "이건 확인하고 다시 알려줄게요.", pronunciation: "Zhège wǒ quèrèn yíxià zài huífù nǐ.", example: "这个我确认一下再回复你。" },
  { id: "zh-upper-1-c4", lessonId: "zh-upper-1", language: "chinese", level: "upper", category: "중급 이상", phrase: "这正是我想说的。", meaning: "그게 바로 제가 하려던 말이에요.", pronunciation: "Zhè zhèng shì wǒ xiǎng shuō de.", example: "对，这正是我想说的。" },
];

export const testQuestions: TestQuestion[] = [
  { id: "en-q1", language: "english", prompt: "‘Could you walk me through it?’의 뜻은?", hint: "중급 이상 표현", options: ["빨리 걸어갈래요?", "차근차근 설명해 줄래요?", "같이 운동할래요?", "다시 시작할까요?"], answer: 1, level: "upper" },
  { id: "en-q2", language: "english", prompt: "I’m looking forward to ___ you.", hint: "기대하는 마음을 표현해요", options: ["meet", "meeting", "met", "meets"], answer: 1, level: "intermediate" },
  { id: "en-q3", language: "english", prompt: "‘How do I get to the cafeteria?’의 뜻은?", hint: "캠퍼스에서 길을 물어요", options: ["식당에 어떻게 가요?", "식당은 몇 시에 열어요?", "식당에서 뭐 먹어요?", "식당이 마음에 들어요?"], answer: 0, level: "beginner" },
  { id: "en-q4", language: "english", prompt: "‘Nice to meet you.’의 뜻은?", hint: "처음 만났을 때 말해요", options: ["또 만나요", "만나서 반가워요", "잘 자요", "맛있게 드세요"], answer: 1, level: "starter" },
  { id: "zh-q1", language: "chinese", prompt: "‘你能具体讲一下吗？’의 뜻은?", hint: "설명을 부탁하는 표현", options: ["지금 출발할까요?", "구체적으로 설명해 줄 수 있나요?", "어디에서 만났어요?", "이건 얼마예요?"], answer: 1, level: "upper" },
  { id: "zh-q2", language: "chinese", prompt: "‘我明白了’의 뜻은?", hint: "이해했을 때 말해요", options: ["모르겠어요", "기다릴게요", "알겠어요", "괜찮아요"], answer: 2, level: "intermediate" },
  { id: "zh-q3", language: "chinese", prompt: "‘请问，食堂怎么走？’의 뜻은?", hint: "캠퍼스에서 길을 물어요", options: ["실례합니다, 식당에 어떻게 가요?", "식당 메뉴가 뭐예요?", "식당은 몇 층이에요?", "같이 식당에 갈래요?"], answer: 0, level: "beginner" },
  { id: "zh-q4", language: "chinese", prompt: "‘认识你很高兴’의 뜻은?", hint: "처음 만났을 때 말해요", options: ["또 만나요", "만나서 반가워요", "잘 지내요", "고마워요"], answer: 1, level: "starter" },
];

export function getLesson(language: Language, level: LevelId): Lesson {
  return (
    lessons.find((lesson) => lesson.language === language && lesson.level === level) ??
    lessons.find((lesson) => lesson.language === language) ??
    lessons[0]
  );
}

export function getCards(language: Language, level: LevelId): Flashcard[] {
  return flashcards.filter((card) => card.language === language && card.level === level);
}

export function getCardById(cardId: string): Flashcard | undefined {
  return flashcards.find((card) => card.id === cardId);
}

export function getTotalCardCount(language?: Language): number {
  return language ? flashcards.filter((card) => card.language === language).length : flashcards.length;
}
