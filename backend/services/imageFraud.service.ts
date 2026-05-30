// backend/services/imageFraud.service.ts
import sharp from 'sharp';
import crypto from 'crypto';
import { createGzip } from 'zlib';
import axios from 'axios';
import FormData from 'form-data';
import { createClient } from '@supabase/supabase-js';

export interface FraudResult {
  isFraud: boolean;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  fraudType: string;
  reasons: string[];
  metrics: any;
  maxSimilarity: number;
  processingTimeMs: number;
}

export class ImageFraudService {
  private similarityIndex: any;
  private config: any;

  constructor(config: any, similarityIndex: any) {
    this.config = config;
    this.similarityIndex = similarityIndex;
    
    // Bind all methods to fix 'this' issues
    this.bytesToHex = this.bytesToHex.bind(this);
    this.hammingSimilarity = this.hammingSimilarity.bind(this);
    this.colorDistance = this.colorDistance.bind(this);
    this.frequencyDistance = this.frequencyDistance.bind(this);
    this.getHorizontalMirror = this.getHorizontalMirror.bind(this);
    this.getVerticalFlip = this.getVerticalFlip.bind(this);
    this.getRotate180 = this.getRotate180.bind(this);
    this.getRotate90 = this.getRotate90.bind(this);
    this.applyMedianFilter = this.applyMedianFilter.bind(this);
    this.preprocessForHashing = this.preprocessForHashing.bind(this);
    this.extractTextureFeatures = this.extractTextureFeatures.bind(this);
    this.extractGradientFeatures = this.extractGradientFeatures.bind(this);
    this.extractFrequencyFeatures = this.extractFrequencyFeatures.bind(this);
    this.calculateEntropy = this.calculateEntropy.bind(this);
    this.estimateCompression = this.estimateCompression.bind(this);
    this.getAspectRatio = this.getAspectRatio.bind(this);
    this.dHash = this.dHash.bind(this);
    this.pHash = this.pHash.bind(this);
    this.histogram = this.histogram.bind(this);
    this.textureHash = this.textureHash.bind(this);
    this.gradientHash = this.gradientHash.bind(this);
    this.generateMirrorHashes = this.generateMirrorHashes.bind(this);
    this.generateQuadrantHashes = this.generateQuadrantHashes.bind(this);
    this.generateMicroGridHashes = this.generateMicroGridHashes.bind(this);
    this.getClipSimilarity = this.getClipSimilarity.bind(this);
    this.getClipEmbedding = this.getClipEmbedding.bind(this);
    this.extractAllFeatures = this.extractAllFeatures.bind(this);
    this.detectFraud = this.detectFraud.bind(this);
  }

  // ==================== UTILITY FUNCTIONS ====================
  bytesToHex(byteArray: number[]): string {
    return "0x" + Buffer.from(byteArray).toString("hex");
  }

  hammingSimilarity(hex1: string, hex2: string): number {
    try {
      const cleanHex1 = hex1.startsWith('0x') ? hex1.slice(2) : hex1;
      const cleanHex2 = hex2.startsWith('0x') ? hex2.slice(2) : hex2;
      
      const buf1 = Buffer.from(cleanHex1, 'hex');
      const buf2 = Buffer.from(cleanHex2, 'hex');
      const minLength = Math.min(buf1.length, buf2.length);
      
      let distance = 0;
      for (let i = 0; i < minLength; i++) {
        let xor = buf1[i] ^ buf2[i];
        while (xor) {
          distance += xor & 1;
          xor >>= 1;
        }
      }
      
      const totalBits = minLength * 8;
      return totalBits > 0 ? ((totalBits - distance) / totalBits) * 100 : 0;
    } catch {
      return 0;
    }
  }

  colorDistance(buf1: Buffer, buf2: Buffer): number {
    let diff = 0;
    for (let i = 0; i < buf1.length; i++) {
      diff += Math.abs(buf1[i] - buf2[i]);
    }
    const maxDiff = buf1.length * 255;
    return 100 - ((diff / maxDiff) * 100);
  }

  frequencyDistance(buf1: Buffer, buf2: Buffer): number {
    const f1 = new Float32Array(buf1.buffer, buf1.byteOffset, buf1.byteLength / 4);
    const f2 = new Float32Array(buf2.buffer, buf2.byteOffset, buf2.byteLength / 4);
    
    let dot = 0;
    let norm1 = 0;
    let norm2 = 0;
    
    for (let i = 0; i < f1.length; i++) {
      dot += f1[i] * f2[i];
      norm1 += f1[i] * f1[i];
      norm2 += f2[i] * f2[i];
    }
    
    return (dot / (Math.sqrt(norm1) * Math.sqrt(norm2))) * 100;
  }

  // ==================== TRANSFORM FUNCTIONS ====================
  getHorizontalMirror(buffer: Buffer, size: number = 32): Buffer {
    const original = new Uint8Array(buffer);
    const mirrored = new Uint8Array(buffer.length);
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        mirrored[row * size + (size - 1 - col)] = original[row * size + col];
      }
    }
    return Buffer.from(mirrored);
  }

  getVerticalFlip(buffer: Buffer, size: number = 32): Buffer {
    const original = new Uint8Array(buffer);
    const flipped = new Uint8Array(buffer.length);
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        flipped[(size - 1 - row) * size + col] = original[row * size + col];
      }
    }
    return Buffer.from(flipped);
  }

  getRotate180(buffer: Buffer, size: number = 32): Buffer {
    const original = new Uint8Array(buffer);
    const rotated = new Uint8Array(buffer.length);
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        rotated[(size - 1 - row) * size + (size - 1 - col)] = original[row * size + col];
      }
    }
    return Buffer.from(rotated);
  }

  getRotate90(buffer: Buffer, size: number = 32): Buffer {
    const original = new Uint8Array(buffer);
    const rotated = new Uint8Array(buffer.length);
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        rotated[col * size + (size - 1 - row)] = original[row * size + col];
      }
    }
    return Buffer.from(rotated);
  }

  // ==================== FEATURE EXTRACTORS ====================
  async applyMedianFilter(buffer: Buffer): Promise<Buffer> {
    const pixels = new Uint8Array(buffer);
    const filtered = new Uint8Array(1024);
    
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const neighbors: number[] = [];
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const ny = y + dy;
            const nx = x + dx;
            if (ny >= 0 && ny < 32 && nx >= 0 && nx < 32) {
              neighbors.push(pixels[ny * 32 + nx]);
            }
          }
        }
        neighbors.sort((a, b) => a - b);
        filtered[y * 32 + x] = neighbors[Math.floor(neighbors.length / 2)];
      }
    }
    return Buffer.from(filtered);
  }

  async preprocessForHashing(fileBuffer: Buffer): Promise<Buffer> {
    let processed = await sharp(fileBuffer)
      .grayscale()
      .resize(32, 32, { fit: 'fill', kernel: sharp.kernel.lanczos3 })
      .raw()
      .toBuffer();

    processed = await this.applyMedianFilter(processed);

    const pixels = new Uint8Array(processed);
    const mean = pixels.reduce((a, b) => a + b, 0) / pixels.length;
    for (let i = 0; i < pixels.length; i++) {
      let val = pixels[i] - mean;
      val = Math.max(0, Math.min(255, val + 128));
      pixels[i] = val;
    }

    return Buffer.from(pixels);
  }

  async extractTextureFeatures(imageBuffer: Buffer): Promise<Buffer> {
    const { data, info } = await sharp(imageBuffer)
      .grayscale()
      .resize(64, 64, { fit: 'fill' })
      .raw()
      .toBuffer({ resolveWithObject: true });

    const pixels = new Uint8Array(data);
    const lbp = new Uint8Array(64 * 64);
    
    for (let y = 1; y < info.height - 1; y++) {
      for (let x = 1; x < info.width - 1; x++) {
        const center = pixels[y * info.width + x];
        let pattern = 0;
        let bit = 0;
        
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dy === 0 && dx === 0) continue;
            const neighbor = pixels[(y + dy) * info.width + (x + dx)];
            if (neighbor > center) {
              pattern |= (1 << bit);
            }
            bit++;
          }
        }
        lbp[y * info.width + x] = pattern;
      }
    }
    return Buffer.from(lbp);
  }

  async extractGradientFeatures(imageBuffer: Buffer): Promise<Buffer> {
    const grayscale = await sharp(imageBuffer)
      .grayscale()
      .resize(32, 32, { fit: 'fill' })
      .raw()
      .toBuffer();

    const pixels = new Uint8Array(grayscale);
    const gradients = new Uint8Array(32 * 32 * 2);
    
    for (let y = 1; y < 31; y++) {
      for (let x = 1; x < 31; x++) {
        const idx = y * 32 + x;
        
        const gx = -1 * pixels[(y-1)*32 + (x-1)] + 1 * pixels[(y-1)*32 + (x+1)] +
                   -2 * pixels[y*32 + (x-1)] + 2 * pixels[y*32 + (x+1)] +
                   -1 * pixels[(y+1)*32 + (x-1)] + 1 * pixels[(y+1)*32 + (x+1)];
        
        const gy = -1 * pixels[(y-1)*32 + (x-1)] + -2 * pixels[(y-1)*32 + x] + -1 * pixels[(y-1)*32 + (x+1)] +
                   1 * pixels[(y+1)*32 + (x-1)] + 2 * pixels[(y+1)*32 + x] + 1 * pixels[(y+1)*32 + (x+1)];
        
        const magnitude = Math.min(255, Math.sqrt(gx*gx + gy*gy));
        const direction = Math.atan2(gy, gx) * 180 / Math.PI;
        const normDirection = Math.floor((direction + 180) / 360 * 255);
        
        gradients[idx * 2] = magnitude;
        gradients[idx * 2 + 1] = normDirection;
      }
    }
    return Buffer.from(gradients);
  }

  async extractFrequencyFeatures(imageBuffer: Buffer): Promise<Buffer> {
    const small = await sharp(imageBuffer)
      .grayscale()
      .resize(16, 16, { fit: 'fill' })
      .raw()
      .toBuffer();

    const pixels = new Uint8Array(small);
    const freq = new Float32Array(16 * 16);
    
    for (let u = 0; u < 8; u++) {
      for (let v = 0; v < 8; v++) {
        let sum = 0;
        for (let x = 0; x < 16; x++) {
          for (let y = 0; y < 16; y++) {
            sum += pixels[x*16 + y] * 
                   Math.cos((2*x+1) * u * Math.PI / 32) * 
                   Math.cos((2*y+1) * v * Math.PI / 32);
          }
        }
        freq[u*8 + v] = Math.abs(sum);
      }
    }
    return Buffer.from(freq.buffer);
  }

  calculateEntropy(buffer: Buffer): number {
    const histogram = new Array(256).fill(0);
    for (const byte of buffer) histogram[byte]++;
    
    let entropy = 0;
    const total = buffer.length;
    for (const count of histogram) {
      if (count > 0) {
        const p = count / total;
        entropy -= p * Math.log2(p);
      }
    }
    return entropy;
  }

  async estimateCompression(imageBuffer: Buffer): Promise<number> {
    return new Promise((resolve) => {
      const gzip = createGzip();
      const chunks: Buffer[] = [];
      gzip.on('data', (chunk) => chunks.push(chunk));
      gzip.on('end', () => {
        const compressed = Buffer.concat(chunks);
        resolve((imageBuffer.length / compressed.length) * 100);
      });
      gzip.end(imageBuffer);
    });
  }

  async getAspectRatio(fileBuffer: Buffer): Promise<{ width: number; height: number }> {
    const metadata = await sharp(fileBuffer).metadata();
    return {
      width: metadata.width || 0,
      height: metadata.height || 0
    };
  }

  // ==================== HASHING FUNCTIONS ====================
  dHash(buffer: Buffer, size: number = 32): string {
    const hashBits: string[] = [];
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size - 1; col++) {
        const left = buffer[row * size + col];
        const right = buffer[row * size + col + 1];
        hashBits.push(left > right ? "1" : "0");
      }
    }
    const byteArray: number[] = [];
    for (let i = 0; i < hashBits.length; i += 8) {
      const chunk = hashBits.slice(i, i + 8);
      const byteStr = chunk.join("").padEnd(8, "0");
      byteArray.push(parseInt(byteStr, 2));
    }
    return this.bytesToHex(byteArray);
  }

  pHash(buffer: Buffer, size: number = 32): string {
    const smallSize = 8;
    const matrix: number[][] = [];
    for (let i = 0; i < size; i++) matrix.push(Array.from(buffer.slice(i * size, i * size + size)));

    const dct: number[][] = Array.from({ length: size }, () => new Array(size).fill(0));
    const c = (i: number) => (i === 0 ? 1 / Math.sqrt(2) : 1);

    for (let u = 0; u < smallSize; u++) {
      for (let v = 0; v < smallSize; v++) {
        let sum = 0;
        for (let x = 0; x < size; x++) {
          for (let y = 0; y < size; y++) {
            sum += matrix[x][y] * 
                   Math.cos(((2 * x + 1) * u * Math.PI) / (2 * size)) * 
                   Math.cos(((2 * y + 1) * v * Math.PI) / (2 * size));
          }
        }
        dct[u][v] = (2 / size) * c(u) * c(v) * sum;
      }
    }

    const values: number[] = [];
    for (let i = 0; i < smallSize; i++) {
      for (let j = 0; j < smallSize; j++) {
        if (i !== 0 || j !== 0) values.push(dct[i][j]);
      }
    }

    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    let bits = "";
    for (const v of values) bits += v > avg ? "1" : "0";

    const byteArray: number[] = [];
    for (let i = 0; i < bits.length; i += 8) {
      const byte = bits.slice(i, i + 8).padEnd(8, "0");
      byteArray.push(parseInt(byte, 2));
    }
    return this.bytesToHex(byteArray);
  }

  histogram(buffer: Buffer): string {
    const buckets = new Array(16).fill(0);
    const pixels = new Uint8Array(buffer);
    for (let i = 0; i < pixels.length; i++) buckets[Math.floor(pixels[i] / 16)]++;
    const total = pixels.length;
    const normalized = buckets.map(b => Math.round((b / total) * 255));
    return this.bytesToHex(normalized);
  }

  textureHash(buffer: Buffer): string {
    const lbp = new Uint8Array(buffer);
    const histogram = new Array(256).fill(0);
    for (const value of lbp) histogram[value]++;
    
    const bits: string[] = [];
    const mean = histogram.reduce((a, b) => a + b, 0) / histogram.length;
    for (const count of histogram) bits.push(count > mean ? "1" : "0");
    
    const byteArray: number[] = [];
    for (let i = 0; i < bits.length; i += 8) {
      byteArray.push(parseInt(bits.slice(i, i + 8).join("").padEnd(8, "0"), 2));
    }
    return this.bytesToHex(byteArray);
  }

  gradientHash(buffer: Buffer): string {
    const gradients = new Uint8Array(buffer);
    const magnitudeHist = new Array(32).fill(0);
    const directionHist = new Array(16).fill(0);
    
    for (let i = 0; i < gradients.length; i += 2) {
      const mag = gradients[i] >> 3;
      const dir = gradients[i + 1] >> 4;
      magnitudeHist[mag]++;
      directionHist[dir]++;
    }
    
    const combined = [...magnitudeHist, ...directionHist];
    const mean = combined.reduce((a, b) => a + b, 0) / combined.length;
    
    const bits: string[] = [];
    for (const val of combined) {
      bits.push(val > mean ? "1" : "0");
    }
    
    const byteArray: number[] = [];
    for (let i = 0; i < bits.length; i += 8) {
      const chunk = bits.slice(i, i + 8);
      const byteStr = chunk.join("").padEnd(8, "0");
      byteArray.push(parseInt(byteStr, 2));
    }
    return this.bytesToHex(byteArray);
  }

  generateMirrorHashes(processedBuffer: Buffer): { dhash: string; phash: string } {
    const pixels = new Uint8Array(processedBuffer);
    const mirrored = new Uint8Array(1024);
    for (let row = 0; row < 32; row++) {
      for (let col = 0; col < 32; col++) {
        mirrored[row * 32 + (31 - col)] = pixels[row * 32 + col];
      }
    }
    const mirrorBuffer = Buffer.from(mirrored);
    return { 
      dhash: this.dHash(mirrorBuffer), 
      phash: this.pHash(mirrorBuffer) 
    };
  }

  generateQuadrantHashes(buffer: Buffer): any {
    const pixels = new Uint8Array(buffer);
    const quadrants: { tl: number[]; tr: number[]; bl: number[]; br: number[] } = { 
      tl: [], tr: [], bl: [], br: [] 
    };
    
    for (let row = 0; row < 32; row++) {
      for (let col = 0; col < 32; col++) {
        const pixel = pixels[row * 32 + col];
        if (row < 16 && col < 16) quadrants.tl.push(pixel);
        else if (row < 16 && col >= 16) quadrants.tr.push(pixel);
        else if (row >= 16 && col < 16) quadrants.bl.push(pixel);
        else quadrants.br.push(pixel);
      }
    }
    
    const quadrantHash = (values: number[]): string => {
      const avg = values.reduce((a, b) => a + b, 0) / values.length;
      let bits = "";
      for (const v of values) bits += v > avg ? "1" : "0";
      const bytes: number[] = [];
      for (let i = 0; i < bits.length; i += 8) {
        bytes.push(parseInt(bits.slice(i, i + 8).padEnd(8, "0"), 2));
      }
      return this.bytesToHex(bytes.slice(0, 32));
    };
    
    return {
      tl: quadrantHash(quadrants.tl),
      tr: quadrantHash(quadrants.tr),
      bl: quadrantHash(quadrants.bl),
      br: quadrantHash(quadrants.br)
    };
  }

  generateMicroGridHashes(buffer: Buffer): string[] {
    const size = 32;
    const regions: string[] = [];
    const step = size / 4;

    for (let ry = 0; ry < 4; ry++) {
      for (let rx = 0; rx < 4; rx++) {
        const regionPixels: number[] = [];
        for (let y = 0; y < step; y++) {
          for (let x = 0; x < step; x++) {
            regionPixels.push(buffer[(ry * step + y) * size + (rx * step + x)]);
          }
        }
        const avg = regionPixels.reduce((a, b) => a + b, 0) / regionPixels.length;
        let bits = "";
        for (const p of regionPixels) bits += p > avg ? "1" : "0";
        const bytes: number[] = [];
        for (let i = 0; i < bits.length; i += 8) {
          bytes.push(parseInt(bits.slice(i, i + 8).padEnd(8, "0"), 2));
        }
        regions.push(this.bytesToHex(bytes));
      }
    }
    return regions;
  }

  // ==================== CLIP SERVICE ====================
  async getClipSimilarity(img1Buffer: Buffer, img2Buffer: Buffer): Promise<number> {
    if (!this.config.clip.enabled) return -1;
    
    try {
      const formData = new FormData();
      formData.append('file1', img1Buffer, 'image1.jpg');
      formData.append('file2', img2Buffer, 'image2.jpg');

      const response = await axios.post(`${this.config.clip.serviceUrl}/compare`, formData, {
        headers: formData.getHeaders(),
        timeout: this.config.clip.timeout
      });

      return response.data.similarity;
    } catch (error) {
      console.log(`⚠️ CLIP unavailable`);
      return -1;
    }
  }

  async getClipEmbedding(imageBuffer: Buffer): Promise<number[] | null> {
    try {
      const formData = new FormData();
      formData.append('file', imageBuffer, 'image.jpg');

      const response = await axios.post(`${this.config.clip.serviceUrl}/embed`, formData, {
        headers: formData.getHeaders(),
        timeout: this.config.clip.timeout
      });

      return response.data.embedding;
    } catch {
      return null;
    }
  }

  // ==================== MAIN EXTRACTION PIPELINE ====================
  async extractAllFeatures(imageBuffer: Buffer): Promise<any> {
    const processedBuffer = await this.preprocessForHashing(imageBuffer);
    const edgeBuffer = await sharp(imageBuffer)
      .grayscale()
      .resize(32, 32, { fit: 'fill' })
      .convolve({ width: 3, height: 3, kernel: [0, 1, 0, 1, -4, 1, 0, 1, 0] })
      .raw()
      .toBuffer();
    const colorBuffer = await sharp(imageBuffer)
      .resize(8, 8, { fit: 'fill' })
      .removeAlpha()
      .raw()
      .toBuffer();
    const textureBuffer = await this.extractTextureFeatures(imageBuffer);
    const gradientBuffer = await this.extractGradientFeatures(imageBuffer);
    const frequencyBuffer = await this.extractFrequencyFeatures(imageBuffer);
    
    const phash = this.pHash(processedBuffer);
    const dhash = this.dHash(processedBuffer);
    const hist = this.histogram(processedBuffer);
    const texture = this.textureHash(textureBuffer);
    const gradient = this.gradientHash(gradientBuffer);
    const gridHashes = this.generateMicroGridHashes(processedBuffer);
    const entropy = this.calculateEntropy(processedBuffer);
    const compression = await this.estimateCompression(imageBuffer);
    const aspect = await this.getAspectRatio(imageBuffer);
    
    const featureVector = [
      parseInt(phash.slice(2, 10), 16) / 0xFFFFFFFF || 0,
      parseInt(dhash.slice(2, 10), 16) / 0xFFFFFFFF || 0,
      parseInt(hist.slice(2, 10), 16) / 0xFFFFFFFF || 0,
      parseInt(texture.slice(2, 10), 16) / 0xFFFFFFFF || 0,
      parseInt(gradient.slice(2, 10), 16) / 0xFFFFFFFF || 0,
      entropy / 8,
      compression / 200,
      aspect.width / 5000,
      aspect.height / 5000
    ];
    
    return {
      processedBuffer,
      edgeBuffer,
      colorBuffer,
      textureBuffer,
      gradientBuffer,
      frequencyBuffer,
      phash,
      dhash,
      histogram: hist,
      textureHash: texture,
      gradientHash: gradient,
      gridHashes,
      entropy,
      compression,
      aspect,
      featureVector
    };
  }

  // ==================== MAIN FRAUD DETECTION ====================
  async detectFraud(
    newImageBuffer: Buffer,
    existingRecords: any[],
    userId: string
  ): Promise<FraudResult> {
    const startTime = Date.now();
    const reasons: string[] = [];
    
    if (existingRecords.length === 0) {
      return { 
        isFraud: false, 
        reasons: [], 
        metrics: {}, 
        maxSimilarity: 0,
        processingTimeMs: Date.now() - startTime,
        confidence: 'LOW',
        fraudType: 'NONE'
      };
    }
    
    console.log(`\n🔍 IMAGE DETECTION - ${existingRecords.length} existing records`);
    
    const newFeatures = await this.extractAllFeatures(newImageBuffer);
    
    const cacheKey = `${newFeatures.phash.substring(0, 20)}`;
    const cached = this.similarityIndex.getCache(cacheKey);
    if (cached) {
      console.log(`   📦 Using cached result`);
      return cached;
    }
    
    let maxSimilarity = 0;
    const metrics: any = {};
    
    for (const record of existingRecords) {
      try {
        if (!record.phash) continue;
        
        // Download record image
        const supabase = createClient(
          process.env.SUPABASE_URL!,
          process.env.SUPABASE_SERVICE_KEY!
        );
        
        const { data } = await supabase.storage
          .from(process.env.SUPABASE_BUCKET_NAME!)
          .download(record.storage_path);
          
        if (!data) continue;
        
        const recordBuffer = Buffer.from(await data.arrayBuffer());
        const recordFeatures = await this.extractAllFeatures(recordBuffer);
        
        // Calculate similarities
        const globalSim = Math.max(
          this.hammingSimilarity(newFeatures.phash, recordFeatures.phash),
          this.hammingSimilarity(newFeatures.dhash, recordFeatures.dhash)
        );
        
        if (globalSim > 90) {
          reasons.push(`🔴 Similar to: ${record.file_name} (${globalSim.toFixed(1)}%)`);
        }
        
        maxSimilarity = Math.max(maxSimilarity, globalSim);
        
      } catch (error) {
        continue;
      }
    }
    
    const result: FraudResult = {
      isFraud: reasons.length > 0,
      reasons,
      metrics,
      maxSimilarity,
      processingTimeMs: Date.now() - startTime,
      confidence: reasons.length > 0 ? 'HIGH' : 'LOW',
      fraudType: reasons.length > 0 ? 'IMAGE_MATCH' : 'NONE'
    };
    
    this.similarityIndex.setCache(cacheKey, result);
    return result;
  }
}