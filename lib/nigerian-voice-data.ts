export interface NigerianVoiceParagraph {
  id: number;
  text: string;
  pidginText: string;
  category: string;
  estimatedSeconds: number;
}

export const NIGERIAN_VOICE_REWARD = 30;
export const NIGERIAN_VOICE_MIN_DURATION = 60;
export const NIGERIAN_VOICE_MIN_WORDS = 120;
export const NIGERIAN_VOICE_MAX_WORDS = 150;

export const NIGERIAN_VOICE_PARAGRAPHS: NigerianVoiceParagraph[] = [
  {
    id: 1,
    category: "Personal Introduction",
    estimatedSeconds: 60,
    text: `My name is Daniel, and I live in Asaba, Delta State, Nigeria. I enjoy meeting new people and learning about different communities. I work during the week, but I always make time for my family and friends. Every morning, I wake up early, prepare for the day, and plan the activities I need to complete. I believe that good communication helps people understand one another and build stronger relationships. Nigeria is a country with many languages, cultures, traditions, and interesting places. I enjoy listening to people speak because every person has a different story and way of expressing ideas. In my free time, I read, listen to music, and learn useful skills. My goal is to keep improving myself and contribute positively to my community.`,
    pidginText: `My name na Daniel, and I dey live for Asaba, Delta State, Nigeria. I like to meet new people and learn about different communities. I dey work during the week, but I always make time for my family and friends. Every morning, I dey wake up early, prepare for the day, and plan the things wey I need to do. I believe say better communication dey help people understand one another and build stronger relationships. Nigeria na country wey get many languages, cultures, traditions, and interesting places. I like to listen to people when dem dey talk because everybody get their own story and way of explaining things. When I get free time, I dey read, listen to music, and learn useful skills. My goal na to continue improving myself and contribute positively to my community.`,
  },

  {
    id: 2,
    category: "Family Life",
    estimatedSeconds: 60,
    text: `Family is an important part of my life because family members support one another during good and difficult times. There are four people in my immediate family: my father, my mother, my younger brother, and me. My father works hard to provide for the household, while my mother takes care of many family activities. My younger brother enjoys playing football and watching educational programmes. In the evening, we sometimes sit together, discuss what happened during the day, and share our experiences. We also help one another with household responsibilities. During special occasions, we prepare meals and welcome relatives who come to visit. I believe that respect, patience, honesty, and kindness help families remain united. Even when people disagree, listening carefully and speaking politely can help everyone find a peaceful solution.`,
    pidginText: `Family na important part of my life because family members dey support one another when things dey go well and when wahala show. Four people dey my immediate family: my papa, my mama, my younger brother, and me. My papa dey work hard to provide for the house, while my mama dey handle many family activities. My younger brother like to play football and watch programmes wey dey teach useful things. For evening, sometimes we dey sit together, discuss wetin happen during the day, and share our experiences. We dey also help one another with housework. When special occasions come, we dey prepare food and welcome relatives wey come visit us. I believe say respect, patience, honesty, and kindness dey help family stay together. Even when people no agree, listening carefully and talking politely fit help everybody find peaceful solution.`,
  },

  {
    id: 3,
    category: "Education",
    estimatedSeconds: 60,
    text: `Education gives people the knowledge and confidence they need to make better decisions. When I was younger, I enjoyed learning new subjects and asking questions whenever I did not understand something. My teachers encouraged me to read regularly, complete my assignments, and respect other students. I believe that learning should continue even after someone finishes school because the world keeps changing. Today, people can learn through books, training programmes, practical experience, and online lessons. Technology has made it easier to access information, but students must still check whether the information they find is correct. A good learner should be patient, curious, and willing to practise. Education is not only about passing examinations; it also teaches responsibility, problem solving, teamwork, and how to contribute meaningfully to society.`,
    pidginText: `Education dey give people the knowledge and confidence wey dem need to make better decisions. When I small, I enjoy learning new subjects and asking questions anytime I no understand something. My teachers dey encourage me to read regularly, finish my assignments, and respect other students. I believe say learning suppose continue even after person finish school because the world dey change every time. Today, people fit learn through books, training programmes, practical experience, and online lessons. Technology don make am easier to get information, but students still need to check whether the information wey dem find na correct one. Good learner suppose get patience, curiosity, and willingness to practise. Education no be only about passing examinations; e dey also teach responsibility, problem solving, teamwork, and how to contribute well to society.`,
  },

  {
    id: 4,
    category: "Daily Activities",
    estimatedSeconds: 60,
    text: `My daily routine helps me organise my time and complete important responsibilities. I usually wake up early, make my bed, brush my teeth, and take a bath before preparing breakfast. After eating, I check my plans and decide which activities require attention first. During the day, I may work, attend meetings, visit a shop, or complete personal tasks. I try not to waste too much time because every day provides an opportunity to achieve something useful. In the afternoon, I take a short break and have a meal. When I finish my work, I return home and spend some time relaxing. Before going to bed, I review what I have accomplished and prepare for the next day. A simple routine helps me stay organised and focused.`,
    pidginText: `My daily routine dey help me arrange my time and finish important responsibilities. Most times, I dey wake up early, arrange my bed, brush my teeth, and take my bath before I prepare breakfast. After I don chop, I dey check my plans and decide which activities I need to handle first. During the day, I fit work, attend meetings, visit shop, or finish some personal work. I dey try not to waste too much time because every day get opportunity to achieve something useful. For afternoon, I dey take small break and eat. When I finish my work, I dey go back home and relax for some time. Before I sleep, I dey check wetin I don achieve and prepare for the next day. Simple routine dey help me stay organised and focus.`,
  },

  {
    id: 5,
    category: "Shopping and Market",
    estimatedSeconds: 60,
    text: `Last Saturday, I visited a busy market to buy food and other household items. I prepared a shopping list before leaving home so that I would remember everything I needed. At the market, I saw sellers displaying fresh vegetables, fruits, rice, beans, fish, and different cooking ingredients. I greeted one woman who sells tomatoes and asked for the price of a basket. We discussed the price politely, and she agreed to give me a reasonable discount. I also bought onions, pepper, cooking oil, and some oranges. Before paying, I checked the items carefully to make sure they were fresh and in good condition. Shopping at a market can be interesting because people communicate, negotiate, and exchange information. Planning before shopping also helps people control their spending.`,
    pidginText: `Last Saturday, I go busy market to buy food and other things for house. Before I comot for house, I write shopping list so that I no go forget anything wey I need. When I reach market, I see sellers wey dey display fresh vegetables, fruits, rice, beans, fish, and different things wey people dey use cook. I greet one woman wey dey sell tomatoes and ask how much one basket cost. We discuss the price politely, and she agree to reduce the money small for me. I still buy onions, pepper, cooking oil, and some oranges. Before I pay, I check the things carefully to make sure say dem fresh and dey good condition. Market shopping fit interesting because people dey communicate, bargain, and share information. Planning before shopping dey also help people control how dem spend money.`,
  },

    {
    id: 6,
    category: "Sports and Entertainment",
    estimatedSeconds: 60,
    text: `Football is one of the most popular sports in Nigeria, and millions of people follow different clubs around the world. Some Nigerian supporters enjoy watching Manchester United, Chelsea, Arsenal, Liverpool, Manchester City, and Tottenham Hotspur. Others support international clubs such as Real Madrid, Barcelona, Bayern Munich, and Paris Saint-Germain. Nigeria also has exciting football clubs, including Enyimba, Rangers International, and Rivers United. I enjoy discussing football with my friends because everyone has a favourite team and a different opinion about players and managers. During important matches, people gather to watch television, celebrate goals, and discuss the results. Football can bring people together even when they support different clubs. Apart from football, Nigerians also enjoy basketball, athletics, music, and films. Sports teach teamwork, discipline, patience, and respect for others.`,
    pidginText: `Football na one of the sports wey plenty people for Nigeria like, and millions of people dey follow different clubs around the world. Some Nigerian supporters dey watch Manchester United, Chelsea, Arsenal, Liverpool, Manchester City, and Tottenham Hotspur. Other people support international clubs like Real Madrid, Barcelona, Bayern Munich, and Paris Saint-Germain. Nigeria still get exciting football clubs like Enyimba, Rangers International, and Rivers United. I like to discuss football with my friends because everybody get their favourite team and different opinion about players and managers. When important matches dey happen, people dey gather to watch television, celebrate goals, and discuss the results. Football fit bring people together even when dem support different clubs. Apart from football, Nigerians still dey enjoy basketball, athletics, music, and films. Sports dey teach teamwork, discipline, patience, and respect for other people.`,
  },

  {
    id: 7,
    category: "Work and Business",
    estimatedSeconds: 60,
    text: `Running a successful business requires planning, patience, and good customer service. A business owner must understand what customers need and provide products or services that solve real problems. It is also important to keep accurate records of sales, expenses, payments, and other daily activities. Many small businesses in Nigeria begin with limited money, but careful management can help them grow gradually. Business owners should treat customers with respect, explain prices clearly, and deliver what they promise. Technology can also help businesses reach more people through mobile phones, websites, and social media. However, business success does not happen overnight. People must be prepared to learn from mistakes, listen to feedback, and improve their services. Honesty and consistency can help a business build trust and maintain good relationships with customers.`,
    pidginText: `To run successful business, person need planning, patience, and better customer service. Business owner suppose understand wetin customers need and provide products or services wey fit solve real problems. E important to keep correct records of sales, expenses, payments, and other things wey happen every day. Many small businesses for Nigeria dey start with small money, but good management fit help dem grow gradually. Business owners suppose respect customers, explain prices clearly, and provide wetin dem promise. Technology fit still help businesses reach more people through mobile phones, websites, and social media. But business success no dey happen overnight. People need to learn from mistakes, listen to feedback, and improve their services. Honesty and consistency fit help business build trust and maintain good relationship with customers.`,
  },

  {
    id: 8,
    category: "Health and Exercise",
    estimatedSeconds: 60,
    text: `Taking care of our health is important because good health helps us enjoy everyday activities. Simple habits can make a positive difference, including eating balanced meals, drinking enough clean water, and getting sufficient sleep. Regular physical activity also helps the body remain strong and active. Some people enjoy walking in the morning, while others prefer jogging, cycling, dancing, or playing football. It is important to choose activities that are suitable for our age and physical condition. Rest is also necessary because the body needs time to recover after work and exercise. People should pay attention to unusual symptoms and seek professional medical advice when necessary. Keeping our surroundings clean can also reduce some health risks. Healthy habits may seem small, but practising them consistently can improve our quality of life.`,
    pidginText: `To take care of our health na important thing because better health dey help us enjoy everyday activities. Simple habits fit make good difference, like eating balanced food, drinking enough clean water, and sleeping well. Regular exercise dey also help the body remain strong and active. Some people like to walk for morning, while others prefer jogging, riding bicycle, dancing, or playing football. E important to choose activities wey match our age and body condition. Rest still dey necessary because the body need time to recover after work and exercise. People suppose pay attention to unusual signs for their body and seek professional medical advice when e necessary. To keep our environment clean fit also reduce some health risks. Healthy habits fit look small, but when person dey practise dem regularly, dem fit improve our quality of life.`,
  },

  {
    id: 9,
    category: "Community and Environment",
    estimatedSeconds: 60,
    text: `A clean and peaceful community benefits everyone who lives there. Residents can work together to keep streets tidy, dispose of rubbish properly, and protect public facilities. When people throw waste into drainage channels, heavy rainfall can cause flooding and damage nearby homes. Community members should therefore avoid blocking gutters and should report serious environmental problems to the appropriate authorities. Neighbours can also organise clean-up activities and encourage children to care for their surroundings. Respect is equally important in a community. People should avoid unnecessary noise, settle disagreements peacefully, and assist older residents when they need help. A strong community is built when individuals understand that their actions affect other people. Small contributions from many residents can make a neighbourhood safer, cleaner, and more comfortable for everybody.`,
    pidginText: `Clean and peaceful community dey benefit everybody wey dey live there. Residents fit work together to keep streets clean, throw rubbish for correct place, and protect public facilities. When people dey throw waste inside drainage, heavy rain fit cause flood and damage houses wey dey nearby. Community members suppose avoid blocking gutters and report serious environmental problems to the correct authorities. Neighbours fit still organise clean-up activities and encourage children to take care of their environment. Respect na also important thing for community. People suppose avoid unnecessary noise, settle disagreement peacefully, and help older residents when dem need assistance. Strong community dey happen when individuals understand say their actions dey affect other people. Small contributions from many residents fit make neighbourhood safer, cleaner, and more comfortable for everybody.`,
  },

  {
    id: 10,
    category: "Travel and Transportation",
    estimatedSeconds: 60,
    text: `Travelling to a new place can be an exciting experience because it allows people to discover different environments and meet new people. Before travelling, I usually check the weather, plan my route, and make sure that I have enough money for transportation and other expenses. In Nigeria, people use buses, taxis, motorcycles, private cars, trains, and boats to move between different locations. The best option often depends on the distance, cost, road conditions, and personal preference. Passengers should follow safety instructions, respect other travellers, and keep their belongings secure. During a journey, I enjoy looking through the window and observing towns, markets, farms, and buildings along the road. Travelling can teach people about different cultures and ways of life. Careful preparation makes journeys more comfortable and enjoyable.`,
    pidginText: `To travel go new place fit be exciting experience because e dey allow people discover different environments and meet new people. Before I travel, I dey check the weather, plan my route, and make sure say I get enough money for transport and other expenses. For Nigeria, people dey use buses, taxis, motorcycles, private cars, trains, and boats to move from one place to another. The best option dey depend on distance, cost, road condition, and wetin person prefer. Passengers suppose follow safety instructions, respect other travellers, and keep their belongings safe. When I dey travel, I like to look through the window and observe towns, markets, farms, and buildings wey dey beside the road. Travelling fit teach people about different cultures and ways of life. Better preparation dey make journey more comfortable and enjoyable.`,
  },
];

export function countNigerianVoiceWords(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0).length;
}

export function countPidginWords(text: string): number {
  return countNigerianVoiceWords(text);
}

export function isValidNigerianVoiceParagraph(
  paragraph: NigerianVoiceParagraph
): boolean {
  const wordCount = countNigerianVoiceWords(paragraph.text);

  return (
    wordCount >= NIGERIAN_VOICE_MIN_WORDS &&
    wordCount <= NIGERIAN_VOICE_MAX_WORDS
  );
}

export function isValidPidginVoiceParagraph(
  paragraph: NigerianVoiceParagraph
): boolean {
  const wordCount = countPidginWords(paragraph.pidginText);

  return (
    wordCount >= NIGERIAN_VOICE_MIN_WORDS &&
    wordCount <= NIGERIAN_VOICE_MAX_WORDS
  );
}

export function isValidCompleteNigerianVoiceParagraph(
  paragraph: NigerianVoiceParagraph
): boolean {
  return (
    isValidNigerianVoiceParagraph(paragraph) &&
    isValidPidginVoiceParagraph(paragraph)
  );
}

export function getAllNigerianVoiceParagraphs(): NigerianVoiceParagraph[] {
  return NIGERIAN_VOICE_PARAGRAPHS;
}

export function getNigerianVoiceById(
  id: number
): NigerianVoiceParagraph | undefined {
  return NIGERIAN_VOICE_PARAGRAPHS.find(
    (paragraph) => paragraph.id === id
  );
}

export function getNigerianVoiceByCategory(
  category: string
): NigerianVoiceParagraph[] {
  return NIGERIAN_VOICE_PARAGRAPHS.filter(
    (paragraph) =>
      paragraph.category.toLowerCase() === category.toLowerCase()
  );
}

export function getRandomNigerianVoice(): NigerianVoiceParagraph {
  const index = Math.floor(
    Math.random() * NIGERIAN_VOICE_PARAGRAPHS.length
  );

  return NIGERIAN_VOICE_PARAGRAPHS[index];
}

export function getTodayNigerianVoice(
  date: Date = new Date()
): NigerianVoiceParagraph {
  const dayNumber = Math.floor(
    date.getTime() / (1000 * 60 * 60 * 24)
  );

  const index =
    ((dayNumber % NIGERIAN_VOICE_PARAGRAPHS.length) +
      NIGERIAN_VOICE_PARAGRAPHS.length) %
    NIGERIAN_VOICE_PARAGRAPHS.length;

  return NIGERIAN_VOICE_PARAGRAPHS[index];
}

export function isNigerianVoiceRecordingLongEnough(
  durationSeconds: number
): boolean {
  return (
    Number.isFinite(durationSeconds) &&
    durationSeconds >= NIGERIAN_VOICE_MIN_DURATION
  );
}

export function isExactlySixtySeconds(
  durationSeconds: number
): boolean {
  return Math.round(durationSeconds) === 60;
}