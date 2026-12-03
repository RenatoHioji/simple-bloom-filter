import { BloomFilter } from './bloom-filter';

describe('BloomFilter', () => {
  it('returns false for any item when empty', () => {
    const filter = new BloomFilter(64, 3);

    expect(filter.mightContain('alice')).toBe(false);
    expect(filter.mightContain('bob')).toBe(false);
    expect(filter.mightContain('')).toBe(false);
  });

  it('never produces false negatives for added items', () => {
    const filter = BloomFilter.fromCapacity(100, 0.01);
    const users = ['alice', 'bob', 'charlie', 'joao@email.com', 'maria_123'];

    for (const user of users) {
      filter.add(user);
    }

    for (const user of users) {
      expect(filter.mightContain(user)).toBe(true);
    }
  });

  it('validates constructor and fromCapacity arguments', () => {
    expect(() => new BloomFilter(0, 3)).toThrow();
    expect(() => new BloomFilter(64, 0)).toThrow();
    expect(() => BloomFilter.fromCapacity(0, 0.01)).toThrow();
    expect(() => BloomFilter.fromCapacity(100, 0)).toThrow();
    expect(() => BloomFilter.fromCapacity(100, 1)).toThrow();
  });

  it('sizes a 1,000,000-user filter at 1% FPR to ~1.14 MB and 7 hashes', () => {
    const filter = BloomFilter.fromCapacity(1_000_000, 0.01);

    expect(filter.bitSize).toBe(9_585_059);
    expect(filter.hashCount).toBe(7);
    expect(filter.byteSize).toBe(Math.ceil(9_585_059 / 8));
    expect(filter.byteSize).toBeLessThan(1_200_000);
  });

  it('keeps empirical false positive rate close to target (1%)', () => {
    const expectedItems = 10_000;
    const targetRate = 0.01;
    const filter = BloomFilter.fromCapacity(expectedItems, targetRate);

    for (let i = 0; i < expectedItems; i++) {
      filter.add(`user_${i}`);
    }

    for (let i = 0; i < expectedItems; i++) {
      expect(filter.mightContain(`user_${i}`)).toBe(true);
    }

    let falsePositives = 0;
    for (let i = 0; i < expectedItems; i++) {
      if (filter.mightContain(`missing_${i}`)) {
        falsePositives++;
      }
    }

    const actualRate = falsePositives / expectedItems;
    expect(actualRate).toBeGreaterThan(0);
    expect(actualRate).toBeLessThan(0.02);
  });
});
