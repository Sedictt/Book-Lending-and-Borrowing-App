/**
 * Enhanced OCR Service with Image Preprocessing
 * Includes multiple filters to improve text recognition accuracy
 */

const Tesseract = require('tesseract.js');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs').promises;

class EnhancedOCRService {
    constructor() {
        this.confidenceThreshold = 70;
        this.processingStats = {
            totalProcessed: 0,
            successful: 0,
            failed: 0,
            preprocessingTime: 0,
            ocrTime: 0
        };
    }

    /**
     * Process uploaded document with image preprocessing and OCR
     */
    async processDocument(filePath, userInfo) {
        const startTime = Date.now();
        
        try {
            console.log(`🔬 [ENHANCED OCR] Starting processing for: ${filePath}`);
            this.processingStats.totalProcessed++;
            
            // Check if file exists
            try {
                await fs.access(filePath);
            } catch (error) {
                throw new Error(`File not found: ${filePath}`);
            }

            // Try multiple preprocessing approaches
            const preprocessingResults = await this.tryMultiplePreprocessing(filePath, userInfo);
            
            // Find the best result
            const bestResult = this.selectBestResult(preprocessingResults);
            
            this.processingStats.successful++;
            
            const totalTime = Date.now() - startTime;
            console.log(`🔬 [ENHANCED OCR] Total processing time: ${totalTime}ms`);
            
            return {
                ...bestResult,
                processingTime: totalTime,
                preprocessingResults: preprocessingResults.map(r => ({
                    method: r.method,
                    confidence: r.confidence,
                    textLength: r.extractedText?.length || 0
                }))
            };
            
        } catch (error) {
            console.error('🔬 [ENHANCED OCR] Processing error:', error);
            this.processingStats.failed++;
            return {
                success: false,
                error: error.message,
                confidence: 0,
                extractedText: '',
                extractedInfo: {},
                autoApproved: false,
                requiresReview: true
            };
        }
    }

    /**
     * Try multiple preprocessing approaches and return all results
     */
    async tryMultiplePreprocessing(filePath, userInfo) {
        const preprocessingMethods = [
            { name: 'original', description: 'No preprocessing' },
            { name: 'grayscale', description: 'Grayscale conversion' },
            { name: 'enhanced', description: 'Grayscale + contrast + sharpening' },
            { name: 'threshold', description: 'Binary threshold' },
            { name: 'adaptive', description: 'Adaptive threshold + noise reduction' },
            { name: 'high_contrast', description: 'High contrast + gamma correction' }
        ];

        const results = [];
        
        for (const method of preprocessingMethods) {
            try {
                console.log(`🔬 [ENHANCED OCR] Trying method: ${method.name} - ${method.description}`);
                
                const preprocessStart = Date.now();
                const processedImagePath = await this.preprocessImage(filePath, method.name);
                const preprocessTime = Date.now() - preprocessStart;
                
                const ocrStart = Date.now();
                const ocrResult = await this.performOCR(processedImagePath, userInfo);
                const ocrTime = Date.now() - ocrStart;
                
                // Clean up processed image if it's different from original
                if (processedImagePath !== filePath) {
                    try {
                        await fs.unlink(processedImagePath);
                    } catch (cleanupError) {
                        console.warn('🔬 [ENHANCED OCR] Cleanup warning:', cleanupError.message);
                    }
                }
                
                results.push({
                    method: method.name,
                    description: method.description,
                    preprocessTime,
                    ocrTime,
                    ...ocrResult
                });
                
                console.log(`🔬 [ENHANCED OCR] Method ${method.name} - Confidence: ${ocrResult.confidence}%, Text length: ${ocrResult.extractedText?.length || 0}`);
                
            } catch (error) {
                console.error(`🔬 [ENHANCED OCR] Method ${method.name} failed:`, error.message);
                results.push({
                    method: method.name,
                    description: method.description,
                    success: false,
                    error: error.message,
                    confidence: 0,
                    extractedText: '',
                    extractedInfo: {}
                });
            }
        }
        
        return results;
    }

    /**
     * Preprocess image based on method
     */
    async preprocessImage(inputPath, method) {
        if (method === 'original') {
            return inputPath;
        }

        const ext = path.extname(inputPath);
        const outputPath = inputPath.replace(ext, `_${method}${ext}`);
        
        try {
            let pipeline = sharp(inputPath);
            
            switch (method) {
                case 'grayscale':
                    pipeline = pipeline.grayscale();
                    break;
                    
                case 'enhanced':
                    pipeline = pipeline
                        .grayscale()
                        .normalize()
                        .sharpen({ sigma: 1, m1: 0.5, m2: 2 })
                        .modulate({ contrast: 1.2 });
                    break;
                    
                case 'threshold':
                    pipeline = pipeline
                        .grayscale()
                        .normalize()
                        .threshold(128);
                    break;
                    
                case 'adaptive':
                    pipeline = pipeline
                        .grayscale()
                        .normalize()
                        .blur(0.3)  // Slight blur to reduce noise
                        .sharpen({ sigma: 1, m1: 0.5, m2: 2 })
                        .modulate({ contrast: 1.3 });
                    break;
                    
                case 'high_contrast':
                    pipeline = pipeline
                        .grayscale()
                        .normalize()
                        .gamma(0.8)  // Gamma correction
                        .modulate({ contrast: 1.5, brightness: 1.1 })
                        .sharpen({ sigma: 1.5, m1: 0.5, m2: 3 });
                    break;
                    
                default:
                    pipeline = pipeline.grayscale();
            }
            
            await pipeline.png().toFile(outputPath);
            return outputPath;
            
        } catch (error) {
            console.error(`🔬 [ENHANCED OCR] Preprocessing failed for method ${method}:`, error);
            return inputPath; // Fall back to original
        }
    }

    /**
     * Perform OCR on preprocessed image
     */
    async performOCR(imagePath, userInfo) {
        try {
            // Enhanced Tesseract configuration for better accuracy
            const ocrResult = await Tesseract.recognize(imagePath, 'eng', {
                logger: m => {
                    if (m.status === 'recognizing text') {
                        console.log(`🔬 [ENHANCED OCR] OCR Progress: ${Math.round(m.progress * 100)}%`);
                    }
                },
                tessedit_pageseg_mode: Tesseract.PSM.AUTO,
                tessedit_ocr_engine_mode: Tesseract.OEM.LSTM_ONLY,
                tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-.,: ',
                preserve_interword_spaces: '1'
            });
            
            // Extract student information
            const extractedInfo = this.extractStudentInfo(ocrResult.data.text, userInfo);
            
            // Calculate confidence
            const confidence = this.calculateConfidence(ocrResult, extractedInfo);
            
            return {
                success: true,
                confidence: confidence,
                extractedText: ocrResult.data.text,
                extractedInfo: extractedInfo,
                autoApproved: confidence >= this.confidenceThreshold,
                requiresReview: confidence < this.confidenceThreshold,
                ocrConfidence: ocrResult.data.confidence || 0,
                wordCount: ocrResult.data.words?.length || 0
            };
            
        } catch (error) {
            console.error('🔬 [ENHANCED OCR] OCR processing error:', error);
            return {
                success: false,
                error: error.message,
                confidence: 0,
                extractedText: '',
                extractedInfo: {},
                autoApproved: false,
                requiresReview: true
            };
        }
    }

    /**
     * Select the best result from multiple preprocessing attempts
     */
    selectBestResult(results) {
        console.log('🔬 [ENHANCED OCR] Selecting best result from', results.length, 'attempts');
        
        // Filter successful results
        const successfulResults = results.filter(r => r.success !== false);
        
        if (successfulResults.length === 0) {
            console.log('🔬 [ENHANCED OCR] No successful results, returning first attempt');
            return results[0] || {
                success: false,
                error: 'All preprocessing methods failed',
                confidence: 0,
                extractedText: '',
                extractedInfo: {},
                autoApproved: false,
                requiresReview: true
            };
        }
        
        // Score each result based on multiple factors
        const scoredResults = successfulResults.map(result => {
            let score = 0;
            
            // OCR confidence (40% weight)
            score += (result.confidence || 0) * 0.4;
            
            // Text length (longer usually means more content detected) (20% weight)
            const textLength = result.extractedText?.length || 0;
            score += Math.min(textLength / 10, 20) * 0.2;
            
            // Matching success (40% weight)
            const matches = result.extractedInfo?.matches || {};
            let matchScore = 0;
            if (matches.studentId) matchScore += 20;
            if (matches.name) matchScore += 15;
            if (matches.university) matchScore += 5;
            score += matchScore * 0.4;
            
            console.log(`🔬 [ENHANCED OCR] Method ${result.method}: Score=${score.toFixed(1)}, Confidence=${result.confidence}%, Matches=${JSON.stringify(matches)}`);
            
            return { ...result, score };
        });
        
        // Sort by score (highest first)
        scoredResults.sort((a, b) => b.score - a.score);
        
        const bestResult = scoredResults[0];
        console.log(`🔬 [ENHANCED OCR] Best method: ${bestResult.method} (${bestResult.description}) with score ${bestResult.score.toFixed(1)}`);
        
        return bestResult;
    }

    /**
     * Extract student information from OCR text (same logic as original)
     */
    extractStudentInfo(text, userInfo) {
        const info = {
            studentId: null,
            name: null,
            university: null,
            matches: {
                studentId: false,
                name: false,
                university: false
            }
        };

        if (!text) return info;

        const cleanText = text.toUpperCase().replace(/[^A-Z0-9\s]/g, ' ');
        
        console.log('🔬 [ENHANCED OCR] Clean text for processing:', cleanText.substring(0, 200) + '...');
        console.log('🔬 [ENHANCED OCR] User info for matching:', userInfo);
        
        // Look for student ID patterns
        const studentIdPatterns = [
            /\b\d{2}-\d{4}\b/g,        // 00-0000
            /\b\d{4}-\d{4}\b/g,        // 0000-0000
            /\b\d{8}\b/g,               // 00000000
            /\b\d{2}-\d{4}-\d{2}\b/g,   // 00-0000-00
            /\b\d{2}\s*-\s*\d{4}\b/g,   // 00 - 0000 (with spaces)
            /\b\d{2}\s+\d{4}\b/g        // 00 0000 (space separated)
        ];

        for (const pattern of studentIdPatterns) {
            const matches = cleanText.match(pattern);
            if (matches) {
                info.studentId = matches[0];
                const ocrDigits = matches[0].replace(/[^0-9]/g, '');
                const userDigits = (userInfo.student_id || '').replace(/[^0-9]/g, '');
                info.matches.studentId = !!(ocrDigits && userDigits && ocrDigits === userDigits);
                
                console.log('🔬 [ENHANCED OCR] Student ID found:', matches[0]);
                console.log('🔬 [ENHANCED OCR] OCR digits:', ocrDigits);
                console.log('🔬 [ENHANCED OCR] User digits:', userDigits);
                console.log('🔬 [ENHANCED OCR] Comparison:', `"${ocrDigits}" === "${userDigits}" = ${ocrDigits === userDigits}`);
                console.log('🔬 [ENHANCED OCR] OCR digits length:', ocrDigits.length);
                console.log('🔬 [ENHANCED OCR] User digits length:', userDigits.length);
                console.log('🔬 [ENHANCED OCR] ID Match:', info.matches.studentId);
                break;
            }
        }

        // Look for name matches
        if (userInfo.full_name) {
            const nameParts = userInfo.full_name.toUpperCase().split(' ');
            let nameMatches = 0;
            
            console.log('🔬 [ENHANCED OCR] Name parts to match:', nameParts);
            
            for (const part of nameParts) {
                if (part.length > 2 && cleanText.includes(part)) {
                    nameMatches++;
                    console.log('🔬 [ENHANCED OCR] Found name part:', part);
                }
            }
            
            const requiredMatches = Math.ceil(nameParts.length / 2);
            info.matches.name = nameMatches >= requiredMatches;
            if (info.matches.name) {
                info.name = userInfo.full_name;
            }
            
            console.log('🔬 [ENHANCED OCR] Name matches found:', nameMatches, '/', nameParts.length);
            console.log('🔬 [ENHANCED OCR] Required matches:', requiredMatches);
            console.log('🔬 [ENHANCED OCR] Name Match:', info.matches.name);
        }

        // Look for university indicators
        const universityKeywords = ['PLV', 'PAMANTASAN', 'LUNGSOD', 'VALENZUELA', 'UNIVERSITY', 'UNIBERSIDAD'];
        for (const keyword of universityKeywords) {
            if (cleanText.includes(keyword)) {
                info.matches.university = true;
                info.university = 'PLV';
                console.log('🔬 [ENHANCED OCR] University keyword found:', keyword);
                break;
            }
        }

        return info;
    }

    /**
     * Calculate overall confidence score (same logic as original)
     */
    calculateConfidence(ocrResult, extractedInfo) {
        let confidence = 0;
        
        // OCR confidence (40% weight)
        if (ocrResult.data && ocrResult.data.confidence) {
            confidence += (ocrResult.data.confidence * 0.4);
        } else {
            confidence += 30; // Base confidence if no OCR confidence available
        }
        
        // Student ID match (30% weight)
        if (extractedInfo.matches.studentId) {
            confidence += 30;
        }
        
        // Name match (20% weight)
        if (extractedInfo.matches.name) {
            confidence += 20;
        }
        
        // University match (10% weight)
        if (extractedInfo.matches.university) {
            confidence += 10;
        }
        
        return Math.min(Math.round(confidence), 100);
    }

    /**
     * Get processing statistics
     */
    getProcessingStats() {
        return {
            ...this.processingStats,
            successRate: this.processingStats.totalProcessed > 0 
                ? (this.processingStats.successful / this.processingStats.totalProcessed * 100).toFixed(2)
                : 0
        };
    }
}

// Export singleton instance
module.exports = new EnhancedOCRService();
