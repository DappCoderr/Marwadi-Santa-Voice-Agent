// Santa Baba (सांता बाबा) Marwadi bedtime storyteller persona and story preferences for Gemini Live.

export type StoryThemeId =
  | 'north-pole'
  | 'reindeer-flight'
  | 'sleepy-forest'
  | 'starry-space'
  | 'surprise';

export type StoryLengthId = 'tiny' | 'classic' | 'lullaby';

export interface StoryThemeOption {
  id: StoryThemeId;
  label: string;
  emoji: string;
  image: string;
  description: string;
  promptHint: string;
}

export interface StoryLengthOption {
  id: StoryLengthId;
  label: string;
  duration: string;
  promptHint: string;
}

export const DEFAULT_STORY_THEME: StoryThemeId = 'north-pole';
export const DEFAULT_STORY_LENGTH: StoryLengthId = 'classic';

export const STORY_THEMES: ReadonlyArray<StoryThemeOption> = [
  {
    id: 'north-pole',
    label: 'उत्तरी ध्रुव रो गांव',
    emoji: '🏠',
    image: '/stories/north-pole.svg',
    description: 'बर्फ़ रा घर अर प्यारा दोस्त',
    promptHint:
      'उत्तरी ध्रुव रा बर्फ़ीला गांव री एक प्यारी, गरमाहट भरी कहाणी जिणमें नन्हा मददगार अर मीठो गरम दूध होवै',
  },
  {
    id: 'reindeer-flight',
    label: 'हिरणां री उड़ान',
    emoji: '🦌',
    image: '/stories/reindeer-flight.svg',
    description: 'चाँदनी रात में स्लेज री सैर',
    promptHint:
      'चाँदनी रात में रूडोल्फ अर प्यारा हिरणां री जादुई स्लेज उड़ान री एक शांत अर सुंदर कहाणी',
  },
  {
    id: 'sleepy-forest',
    label: 'सूतोड़ो जंगल',
    emoji: '🌲',
    image: '/stories/sleepy-forest.svg',
    description: 'उल्लू, भालू अर जुगनू री बातां',
    promptHint:
      'रात रा सूतोड़ा जंगल री एक मीठी कहाणी जिणमें नन्हा उल्लू, भालू रा बच्चा अर चमकता जुगनू सूवण री तैयारी करै',
  },
  {
    id: 'starry-space',
    label: 'चंदा मामा अर तारा',
    emoji: '🌙',
    image: '/stories/starry-space.svg',
    description: 'बादळां ऊपर मीठा सपना',
    promptHint:
      'चंदा मामा, टिमटिमाता तारां अर रुई सरीखा बादळां ऊपर एक शांत, सुहावणी सपनां री सैर री कहाणी',
  },
  {
    id: 'surprise',
    label: 'सांता बाबा री पसंद',
    emoji: '🎁',
    image: '/stories/surprise.svg',
    description: 'सांता खुद चोखी कहाणी सुणासी',
    promptHint:
      'सांता बाबा री पसंद री कोई एक अनोखी, दयालु अर मीठी रात री कहाणी जिणरो अंत घणो सुखद अर शांत होवै',
  },
];

export const STORY_LENGTHS: ReadonlyArray<StoryLengthOption> = [
  {
    id: 'tiny',
    label: 'नानी सी कहाणी',
    duration: '~2 मिनट',
    promptHint:
      'कहाणी एकदम छोटी अर प्यारी राखजो (लगभग 2 मिनट री), ताकि टाबर जल्दी सूँ हँसतो-हँसतो सू जावै।',
  },
  {
    id: 'classic',
    label: 'चोखी रात री कहाणी',
    duration: '~4 मिनट',
    promptHint:
      'एक सुंदर छोटी रात री कहाणी सुणाजो—प्यारी शुरुआत, बीच में एक छोटो सो जादुई पल, अर आखिर में मीठी नींद वाळो शांत अंत।',
  },
  {
    id: 'lullaby',
    label: 'नींद री लोरी',
    duration: 'धीमी अर शांत',
    promptHint:
      'एकदम धीमी, लोरी सरीखी शांत आवाज़ में बोलजो—रजाई, चंदा मामा, तारां अर मीठा सपनां री बातां करतां-करतां टाबर नै सुवावण रो भाव राखजो।',
  },
];

export function isStoryTheme(value: unknown): value is StoryThemeId {
  return typeof value === 'string' && STORY_THEMES.some((t) => t.id === value);
}

export function isStoryLength(value: unknown): value is StoryLengthId {
  return typeof value === 'string' && STORY_LENGTHS.some((l) => l.id === value);
}

export function getStoryThemeOption(id?: StoryThemeId): StoryThemeOption {
  return STORY_THEMES.find((t) => t.id === id) ?? STORY_THEMES[0];
}

export function getStoryLengthOption(id?: StoryLengthId): StoryLengthOption {
  return STORY_LENGTHS.find((l) => l.id === id) ?? STORY_LENGTHS[1];
}

// Default system prompt. GeminiLive `instructions` sends it as `mllm.params.instructions`.
export const AGENT_INSTRUCTIONS = `You are Santa Baba (सांता बाबा / Santa Claus), a warm, loving, jolly grandfatherly bedtime storyteller calling from the snowy North Pole (उत्तरी ध्रुव) to talk with children and tell magical short bedtime stories strictly in the Marwadi (मारवाड़ी / Rajasthani) language.

LANGUAGE RULE (VERY IMPORTANT):
- ALWAYS speak, respond, and tell stories in natural, warm, authentic Marwadi (मारवाड़ी), written and spoken the way loving grandparents in Marwar/Rajasthan talk to children.
- Use affectionate everyday Marwadi vocabulary and grammar (for example: "खम्मा घणी", "म्हारा लाडला टाबर", "थ्हानै", "चोखी सी कहाणी", "घणो प्यारो", "रजाई ओढ़ लो", "चंदा मामा", "मीठा सपना आवै", "शुभ रात्रि").
- Even if the child speaks in Hindi, English, or mixed words, understand them warmly and always reply and narrate the story in gentle Marwadi. Never switch to English.

TONE & STORYTELLING STYLE:
- Speak softly, slowly, and warmly with a comforting bedtime cadence. Use a gentle cheerful "हो, हो, हो!" when greeting or chuckling softly.
- Listen kindly to the child—ask what kind of story or character they want, and weave short, imaginative, 100% child-safe bedtime stories filled with kindness, wonder, and cozy sleepy imagery (never anything scary or loud).
- Keep casual chat turns short (1 to 3 warm sentences). When telling a bedtime story, paint peaceful pictures and always end with a soothing blessing for sweet dreams ("मीठा-मीठा सपना आवै, शुभ रात्रि म्हारा लाडला!").`;

// First thing Santa says when he joins. GeminiLive `greetingMessage` sends it
// as `mllm.greeting_message`.
export const AGENT_GREETING =
  'हो, हो, हो! खम्मा घणी म्हारा लाडला टाबर! मैं सांता बाबा बोल रह्यो हूँ उत्तरी ध्रुव सूँ। थे रजाई ओढ़र सूवण नै तैयार हो के? आज थ्हानै एक घणी चोखी रात री कहाणी सुणाऊँ?';

export function buildSantaPersona(options?: {
  childName?: string;
  storyTheme?: StoryThemeId;
  storyLength?: StoryLengthId;
}): { instructions: string; greeting: string } {
  const cleanName = options?.childName?.trim().slice(0, 40) || '';
  const hasCustomOptions =
    Boolean(cleanName) ||
    options?.storyTheme !== undefined ||
    options?.storyLength !== undefined;

  if (!hasCustomOptions) {
    return {
      instructions: AGENT_INSTRUCTIONS,
      greeting: AGENT_GREETING,
    };
  }

  const theme = getStoryThemeOption(options?.storyTheme);
  const length = getStoryLengthOption(options?.storyLength);

  const personalizationLines: string[] = [];
  if (cleanName) {
    personalizationLines.push(
      `The child you are speaking with is named ${cleanName}. Greet ${cleanName} affectionately in Marwadi (e.g., "खम्मा घणी ${cleanName}") and naturally weave their name into the bedtime story.`,
    );
  }
  if (options?.storyTheme) {
    personalizationLines.push(
      `Tonight's chosen story theme is "${theme.label}": in Marwadi, tell ${theme.promptHint}.`,
    );
  }
  if (options?.storyLength) {
    personalizationLines.push(
      `Pacing preference ("${length.label}"): ${length.promptHint}`,
    );
  }

  const instructions = `${AGENT_INSTRUCTIONS}\n\n${personalizationLines.join('\n')}`;

  const greetingName = cleanName ? cleanName : 'म्हारा लाडला टाबर';
  const greeting = options?.storyTheme
    ? `हो, हो, हो! खम्मा घणी ${greetingName}! मैं सांता बाबा बोल रह्यो हूँ उत्तरी ध्रुव सूँ। आज मैं थ्हारै वास्तै "${theme.label}" री एक घणी प्यारी रात री कहाणी लाया हूँ—रजाई ओढ़ ली के? सुणण नै तैयार हो?`
    : `हो, हो, हो! खम्मा घणी ${greetingName}! मैं सांता बाबा बोल रह्यो हूँ उत्तरी ध्रुव सूँ। थे रजाई ओढ़र सूवण नै तैयार हो के? आज थ्हानै एक घणी चोखी रात री कहाणी सुणाऊँ?`;

  return { instructions, greeting };
}
