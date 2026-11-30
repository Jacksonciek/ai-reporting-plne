import scenarioData from '../../data/demo-scenarios.json';
import documentData from '../../data/documents.json';
import { DemoDocument, DemoScenario } from '@/types';

export interface WelcomeCard {
  title: string;
  scenarioId: string;
  icon: 'chart' | 'file' | 'message';
  gradient: string;
}

export const scenarios = scenarioData.scenarios as DemoScenario[];
export const welcomeCards = scenarioData.welcomeCards as WelcomeCard[];
export const documents = documentData.documents as DemoDocument[];

export const findScenarioById = (id?: string) => scenarios.find((s) => s.id === id);

const normalize = (text: string) => text.replace(/\s+/g, ' ').trim().toLowerCase();

export const findScenarioByQuestion = (question: string) => {
  const target = normalize(question);
  return scenarios.find((s) => normalize(s.question) === target);
};

export const findDocument = (id: string) => documents.find((d) => d.id === id);

/** URL that opens a PDF at a given page (supported by Chrome, Edge, Firefox and Safari viewers). */
export const documentUrl = (doc: DemoDocument, page = 1) => `${doc.file}#page=${page}`;

export const formatRupiah = (value: number) => `Rp ${value.toLocaleString('id-ID')}`;

export const DEMO_FALLBACK_ANSWER =
  'Mode demo hanya menjawab pertanyaan yang sudah disiapkan. Silakan pilih salah satu pertanyaan yang tersedia.';
