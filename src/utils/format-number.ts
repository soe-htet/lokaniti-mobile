import type { Language } from '@/types/settings';
export function formatNumber(value: number | string, language: Language): string {
  return language === 'my' ? String(value).replace(/\d/g, (digit) => '၀၁၂၃၄၅၆၇၈၉'[Number(digit)]) : String(value);
}
