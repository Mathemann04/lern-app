import { describe, expect, it } from 'vitest'
import { rat } from '../rational.ts'
import { moneyNumber, numberTex } from './format.ts'

describe('Zahlen und Beträge runden kaufmännisch', () => {
  it('eine 5 an der letzten Stelle wird aufgerundet, auch wenn der Rechner sie knapp verfehlt', () => {
    // 20,185 · 100 ergibt im Rechner 2018,4999…
    expect(moneyNumber(rat(20185, 1000))).toBe('20{,}19')
    expect(moneyNumber(rat(22245, 1000))).toBe('22{,}25')
    expect(moneyNumber(rat(20184, 1000))).toBe('20{,}18')
    expect(numberTex(17.955)).toBe('17{,}96')
    expect(numberTex(1.005)).toBe('1{,}01')
    expect(numberTex(-1.005)).toBe('-1{,}01')
    expect(numberTex(0)).toBe('0')
  })
  it('jeder halbe Cent zwischen 0 und 100 Euro', () => {
    for (let n = 5; n < 100000; n += 10) {
      const up = (n + 5) / 10
      expect(moneyNumber(rat(n, 1000), 2)).toBe((up / 100).toFixed(2).replace('.', '{,}'))
    }
  })
})
