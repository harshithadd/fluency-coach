import { Category } from './types'

export const CATEGORIES: Category[] = [
  {
    id: 'office',
    label: 'Office & Work',
    icon: '💼',
    description: 'Meetings, emails, presentations, and workplace conversations',
    scenarios: [
      {
        id: 'office-meeting',
        title: 'Team Meeting',
        prompt: 'You are in a team meeting. Your manager just asked for a status update on your project.',
        context: 'Workplace English, professional communication, meeting vocabulary',
      },
      {
        id: 'office-email',
        title: 'Email Writing',
        prompt: 'You need to write a follow-up email to a client who has not responded in a week.',
        context: 'Professional email language, polite follow-up, business writing',
      },
      {
        id: 'office-presentation',
        title: 'Giving a Presentation',
        prompt: 'You are presenting your project findings to the leadership team. Start your opening.',
        context: 'Presentation language, confident speaking, transition phrases',
      },
      {
        id: 'office-feedback',
        title: 'Receiving Feedback',
        prompt: 'Your manager gave you critical feedback on your recent report. Respond professionally.',
        context: 'Receiving criticism gracefully, professional responses, growth mindset language',
      },
    ],
  },
  {
    id: 'social',
    label: 'Social & Daily Life',
    icon: '🗣️',
    description: 'Restaurants, shopping, travel, and everyday situations',
    scenarios: [
      {
        id: 'social-restaurant',
        title: 'At a Restaurant',
        prompt: 'You are ordering food at a busy restaurant. The waiter just came to take your order.',
        context: 'Restaurant vocabulary, polite requests, ordering food naturally',
      },
      {
        id: 'social-shopping',
        title: 'Shopping',
        prompt: 'You want to return an item at a store but you lost the receipt. Talk to the staff.',
        context: 'Shopping vocabulary, negotiation, polite requests',
      },
      {
        id: 'social-travel',
        title: 'Travel & Directions',
        prompt: 'You are lost in a new city and need to ask a local for directions to the nearest subway.',
        context: 'Travel vocabulary, asking for help, directions language',
      },
      {
        id: 'social-doctor',
        title: 'Doctor Appointment',
        prompt: 'You are at the doctor explaining symptoms you have had for the past few days.',
        context: 'Medical vocabulary, describing symptoms, healthcare communication',
      },
    ],
  },
  {
    id: 'smalltalk',
    label: 'Small Talk & Networking',
    icon: '☕',
    description: 'Casual conversations, networking events, and social English',
    scenarios: [
      {
        id: 'smalltalk-intro',
        title: 'Introducing Yourself',
        prompt: 'You just arrived at a networking event and someone walks up to you. Introduce yourself.',
        context: 'Self-introduction, conversational English, networking phrases',
      },
      {
        id: 'smalltalk-weekend',
        title: 'Weekend Plans',
        prompt: 'A colleague asks what you did last weekend. Share your experience naturally.',
        context: 'Casual conversation, storytelling, past tense narration',
      },
      {
        id: 'smalltalk-opinion',
        title: 'Sharing Opinions',
        prompt: 'Your friend asks your opinion on working from home vs going to the office.',
        context: 'Expressing opinions, agreeing/disagreeing politely, discussion phrases',
      },
      {
        id: 'smalltalk-hobby',
        title: 'Talking About Hobbies',
        prompt: 'Someone at a party asks about your hobbies and interests. Tell them about yourself.',
        context: 'Describing hobbies, personal interests, casual conversation',
      },
    ],
  },
]

export function getCategoryById(id: string): Category | undefined {
  return CATEGORIES.find(c => c.id === id)
}

export function getScenarioById(categoryId: string, scenarioId: string) {
  const cat = getCategoryById(categoryId)
  return cat?.scenarios.find(s => s.id === scenarioId)
}
