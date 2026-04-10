import { Category } from '@/lib/types';

export interface GoalPreset {
  id: string;
  category: Category;
  title: string;
  ai_image_prompt: string;
  milestones: string[];
  financial_target: number | null;
  emoji: string;
}

export const GOAL_PRESETS: GoalPreset[] = [
  {
    id: 'preset_dream_apartment',
    category: 'Wealth',
    title: 'Dream Apartment',
    emoji: '🏛️',
    ai_image_prompt:
      'Luxury penthouse apartment interior, floor-to-ceiling windows overlooking a glittering city skyline at dusk, deep emerald green velvet furniture, gold-trimmed shelving with curated objects, warm ambient lighting casting long shadows, fresh white orchids on a marble console, architectural digest editorial style, ultra-sharp 8K, premium minimalist aesthetic, rich jewel tones, no people',
    milestones: [
      'Calculate total move-in budget including deposit, first month, and furnishings',
      'Research 5 target neighborhoods and shortlist 3 ideal buildings',
      'Open a dedicated high-yield savings account and automate monthly contributions',
      'Schedule viewings and document must-haves vs. nice-to-haves in a decision matrix',
      'Secure lease or mortgage pre-approval and sign the agreement',
    ],
    financial_target: 25000,
  },
  {
    id: 'preset_creative_director',
    category: 'Career',
    title: 'Becoming a Creative Director',
    emoji: '🎨',
    ai_image_prompt:
      'Sophisticated creative studio workspace, sleek emerald green accent wall behind a large format mood board covered in campaign tearsheets and color swatches, gold desk lamp illuminating a MacBook and sketchbook, curated shelves with design books and awards, cinematic depth of field, Vogue editorial atmosphere, premium professional aesthetic, deep shadow and highlight contrast, no people',
    milestones: [
      'Audit your current portfolio and identify 3 gaps that a CD role demands',
      'Lead a full creative campaign end-to-end — strategy through final delivery',
      'Build relationships with 2 senior creatives for mentorship and industry visibility',
      'Enroll in an advanced brand strategy or visual identity course and complete it',
      'Update LinkedIn and portfolio to position explicitly as a Creative Director',
    ],
    financial_target: null,
  },
  {
    id: 'preset_krakow_luxury_trip',
    category: 'Social',
    title: '3-Day Luxury Trip to Krakow',
    emoji: '✈️',
    ai_image_prompt:
      'Baroque European city square at golden hour, cobblestone streets reflecting warm light, a luxury boutique hotel facade draped in climbing ivy with glowing emerald-framed windows, gold lanterns lining the promenade, a styled flat-lay of a premium travel journal, silk scarf, and rose gold accessories on a stone ledge, rich jewel-tone palette, cinematic travel editorial photography, no people',
    milestones: [
      'Set a precise trip budget covering flights, 5-star hotel, dining, and experiences',
      'Book a boutique luxury hotel in Stare Miasto at least 6 weeks in advance',
      'Curate a 3-day itinerary: private walking tour, fine dining reservation, wellness morning',
      'Plan and purchase a capsule travel wardrobe aligned with the destination aesthetic',
      'Document the trip with intentional photography and share a polished recap story',
    ],
    financial_target: 3500,
  },
  {
    id: 'preset_personal_brand',
    category: 'Career',
    title: 'Launching a Personal Brand',
    emoji: '⭐',
    ai_image_prompt:
      'Minimalist personal brand editorial shoot concept, flat lay of a custom logo on premium matte business cards, a curated Instagram grid mockup on a smartphone with emerald green and gold color palette, silk ribbon, luxury pen, and monogrammed notebook on a white marble surface, soft directional studio lighting, high-fashion brand identity aesthetic, 8K sharp, no people',
    milestones: [
      'Define your brand archetype, core message, and target audience in a one-page brief',
      'Design a cohesive visual identity: logo, color palette, typography, and content pillars',
      'Launch a polished website and optimized LinkedIn profile aligned to the brand',
      'Publish 12 pieces of cornerstone content across chosen platforms within 30 days',
      'Secure one paid collaboration, speaking slot, or press feature to establish authority',
    ],
    financial_target: 2000,
  },
  {
    id: 'preset_morning_routine',
    category: 'Health',
    title: 'Ultimate Morning Routine',
    emoji: '🌿',
    ai_image_prompt:
      'Serene luxury morning ritual scene, a marble bathroom vanity with emerald green glass vessels, gold faucets, and a neatly arranged skincare collection, soft morning light filtering through sheer curtains onto a linen yoga mat, a steaming matcha latte beside an open journal and fresh eucalyptus stems, calm wellness editorial aesthetic, ultra-clean composition, warm and cool tones balanced, no people',
    milestones: [
      'Define your non-negotiable 60-minute routine and block it in your calendar every day',
      'Prepare your environment the night before: clothes laid out, phone in another room',
      'Practice the full routine consistently for 21 days and log energy and focus scores',
      'Optimize weak points — swap one element that is not delivering results after week one',
      'Maintain the routine for 90 consecutive days and measure impact on productivity',
    ],
    financial_target: null,
  },
  {
    id: 'preset_premium_car',
    category: 'Wealth',
    title: 'Buying a Premium Car',
    emoji: '🚗',
    ai_image_prompt:
      'Sleek luxury sedan parked on a rain-slicked underground showroom floor, dramatic emerald green ambient lighting reflecting off the dark metallic paintwork, gold-toned interior detail visible through the window, spotlights creating sharp reflections, automotive editorial photography, cinematic wide angle, moody and aspirational atmosphere, hyper-detailed, no people',
    milestones: [
      'Define your exact target model, trim level, and maximum out-the-door price',
      'Research financing vs. lease options and get pre-approved for the best rate available',
      'Open a dedicated car savings account and set a monthly contribution target',
      'Test drive shortlisted models and negotiate the best price with at least 2 dealers',
      'Finalize purchase, arrange insurance, and set up a maintenance reserve fund',
    ],
    financial_target: 55000,
  },
  {
    id: 'preset_fitness_transformation',
    category: 'Health',
    title: 'Fitness Transformation',
    emoji: '💪',
    ai_image_prompt:
      'Premium private gym interior at dawn, emerald green accent lighting illuminating polished black equipment, gold-trimmed mirrors reflecting a neatly arranged set of dumbbells and a rolled yoga mat, a sleek water bottle and a training journal on a marble surface, luxury athletic editorial aesthetic, dramatic spotlighting with deep shadows, motivational yet serene, no people',
    milestones: [
      'Book an initial assessment with a certified personal trainer and set measurable 90-day targets',
      'Design a weekly training split covering strength, cardio, and recovery days',
      'Overhaul your nutrition: meal prep Sundays, track macros for the first 30 days',
      'Track weekly progress metrics — body measurements, strength benchmarks, energy levels',
      'Complete a 12-week program, take final measurements, and set your next-level goal',
    ],
    financial_target: 1200,
  },
  {
    id: 'preset_emergency_fund',
    category: 'Wealth',
    title: 'Emergency Fund Kickstart',
    emoji: '🛡️',
    ai_image_prompt:
      'Luxury financial calm aesthetic, a sleek emerald green leather-bound portfolio open beside a gold fountain pen and a high-end savings tracker notebook on a dark walnut desk, a single crisp banknote and a minimalist watch as accent props, warm directional light from a gold desk lamp, editorial money mindset photography, premium and composed, deep jewel tones, no people',
    milestones: [
      'Calculate your 6-month essential expenses figure as your precise savings target',
      'Open a dedicated high-yield savings account separate from your main account',
      'Audit monthly subscriptions and discretionary spending — redirect minimum 20% to the fund',
      'Set up an automatic transfer on payday so saving happens before spending',
      'Reach the 3-month milestone, celebrate, and lock in the habit through to 6 months',
    ],
    financial_target: 12000,
  },
];

export const CATEGORY_COLORS: Record<Category, string> = {
  Career: '#6366F1',
  Health: '#10B981',
  Wealth: '#F59E0B',
  Social: '#EC4899',
  Personal: '#8B5CF6',
};
