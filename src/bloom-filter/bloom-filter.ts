export class BloomFilter {
  private readonly bits: Uint8Array;

  constructor(
    public readonly bitSize: number,
    public readonly hashCount: number,
  ) {
    if (!Number.isInteger(bitSize) || bitSize < 1) {
      throw new Error('bitSize must be a positive integer');
    }
    if (!Number.isInteger(hashCount) || hashCount < 1) {
      throw new Error('hashCount must be a positive integer');
    }

    this.bits = new Uint8Array(Math.ceil(bitSize / 8));
  }

  static fromCapacity(
    expectedItems: number,
    falsePositiveRate: number,
  ): BloomFilter {
    if (expectedItems < 1) {
      throw new Error('expectedItems must be at least 1');
    }
    if (falsePositiveRate <= 0 || falsePositiveRate >= 1) {
      throw new Error('falsePositiveRate must be between 0 and 1 (exclusive)');
    }

    const bitSize = Math.ceil(
      (-expectedItems * Math.log(falsePositiveRate)) / Math.LN2 ** 2,
    );

    const hashCount = Math.max(
      1,
      Math.round((bitSize / expectedItems) * Math.LN2),
    );

    return new BloomFilter(bitSize, hashCount);
  }

  get byteSize(): number {
    return this.bits.byteLength;
  }

  add(value: string): void {
    const h1 = this.fnv1a(value);
    const h2 = (this.djb2(value) | 1) >>> 0;

    for (let i = 0; i < this.hashCount; i++) {
      const position = (h1 + i * h2) % this.bitSize;
      this.setBit(position);
    }
  }

  mightContain(value: string): boolean {
    const h1 = this.fnv1a(value);
    const h2 = (this.djb2(value) | 1) >>> 0;

    for (let i = 0; i < this.hashCount; i++) {
      const position = (h1 + i * h2) % this.bitSize;
      if (!this.getBit(position)) {
        return false;
      }
    }

    return true;
  }

  private setBit(index: number): void {
    const byteIndex = index >>> 3;
    const bitOffset = index & 7;
    this.bits[byteIndex] |= 1 << bitOffset;
  }

  private getBit(index: number): boolean {
    const byteIndex = index >>> 3;
    const bitOffset = index & 7;
    return (this.bits[byteIndex] & (1 << bitOffset)) !== 0;
  }

  private fnv1a(value: string): number {
    let hash = 0x811c9dc5;
    for (let i = 0; i < value.length; i++) {
      hash ^= value.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return hash >>> 0;
  }

  /** djb2 (XOR variant) 32-bit hash */
  private djb2(value: string): number {
    let hash = 5381;
    for (let i = 0; i < value.length; i++) {
      hash = (Math.imul(hash, 33) ^ value.charCodeAt(i)) >>> 0;
    }
    return hash >>> 0;
  }
}
