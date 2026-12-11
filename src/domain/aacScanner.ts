import type { AacTile } from './types';

export const AAC_TILES: AacTile[] = [
  {
    id: 'water',
    title: 'Water Please',
    spokenText: 'I would like a sip of water, please.',
    category: 'comfort',
    icon: 'droplets',
  },
  {
    id: 'pillow',
    title: 'Adjust Position',
    spokenText: 'Could you please help adjust my pillow or seating position?',
    category: 'comfort',
    icon: 'bed',
  },
  {
    id: 'caregiver',
    title: 'Call Caregiver',
    spokenText: 'Please come over when you have a moment. I need assistance.',
    category: 'caregiver',
    icon: 'bell',
    urgent: true,
    action: 'call-caregiver',
  },
  {
    id: 'breathing',
    title: 'Start Calm Breathing',
    spokenText: 'I would like to start a guided calm breathing session.',
    category: 'breathing',
    icon: 'wind',
    action: 'open-breathkin',
  },
  {
    id: 'temperature',
    title: 'Room Temperature',
    spokenText: 'The room temperature feels a bit uncomfortable. Could we adjust it?',
    category: 'comfort',
    icon: 'thermometer',
  },
  {
    id: 'quiet',
    title: 'Quiet Rest',
    spokenText: 'I would like some quiet time to rest my eyes for a few minutes.',
    category: 'status',
    icon: 'moon',
  },
  {
    id: 'comfortable',
    title: 'Feeling Comfortable',
    spokenText: 'I am feeling comfortable right now. Thank you.',
    category: 'status',
    icon: 'check',
  },
  {
    id: 'speak',
    title: 'Want to Talk',
    spokenText: 'I have something I would like to share with you.',
    category: 'caregiver',
    icon: 'message',
  },
];

/**
 * Pure scan-index transition for hands-free AAC row/tile scanning.
 * Freezes scan advancement while `isTalking` is true so CareBridge never
 * interrupts a user who is actively speaking.
 */
export function getNextScanIndex(
  currentIndex: number,
  totalTiles: number,
  isTalking: boolean,
  isScanning: boolean,
): number {
  if (totalTiles <= 0) return 0;
  const safeCurrent = ((currentIndex % totalTiles) + totalTiles) % totalTiles;
  if (!isScanning || isTalking) {
    return safeCurrent;
  }
  return (safeCurrent + 1) % totalTiles;
}
