# 🔍 OCR Document Verification System

## Overview

The Booqy platform now includes a comprehensive OCR (Optical Character Recognition) system for automated student ID verification using **Tesseract.js**. This system allows users to upload their student ID documents and automatically verify their identity through advanced text extraction and validation.

## 🚀 Features

### Core OCR Capabilities
- **Tesseract.js Integration**: Industry-standard OCR engine
- **Multi-format Support**: JPG, PNG, PDF documents
- **Image Preprocessing**: Automatic enhancement for better accuracy
- **Confidence Scoring**: Reliability assessment for extracted data
- **Auto-approval**: High-confidence documents verified instantly
- **Admin Review**: Low-confidence documents queued for manual review

### Security & Validation
- **File Size Limits**: Maximum 5MB per document
- **Format Validation**: Strict file type checking
- **Data Matching**: Cross-reference with registration information
- **Secure Storage**: Encrypted file paths and metadata
- **Automatic Cleanup**: Processed files removed after verification

### User Experience
- **Drag & Drop Upload**: Intuitive file selection
- **Real-time Progress**: Visual feedback during processing
- **Preview System**: Image/document preview before upload
- **Status Tracking**: Complete verification history
- **Mobile Responsive**: Works on all devices

## 📁 File Structure

```
├── services/
│   └── ocrService.js              # Core OCR processing logic
├── routes/
│   └── verification.js            # API endpoints for verification
├── public/
│   ├── verification.html          # Verification interface
│   ├── js/verification.js         # Frontend verification logic
│   └── css/verification.css       # Verification styles
├── database/
│   └── verification_migration.sql # Database schema
├── uploads/
│   └── verification/              # Document storage
└── setup_ocr.js                  # Installation script
```

## 🛠️ Installation & Setup

### 1. Install Dependencies

```bash
# Install OCR-specific packages
npm install tesseract.js@5.0.4 sharp@0.33.2 jimp@0.22.10

# Or run the automated setup
node setup_ocr.js
```

### 2. Database Migration

Run the verification migration to create required tables:

```sql
-- Execute the migration file
mysql -u your_user -p your_database < database/verification_migration.sql
```

### 3. Directory Setup

Ensure upload directories exist:

```bash
mkdir -p uploads/verification
mkdir -p uploads/books
mkdir -p uploads/avatars
```

### 4. Environment Configuration

Add OCR settings to your `.env` file:

```env
# OCR Configuration
OCR_CONFIDENCE_THRESHOLD=70
OCR_MAX_FILE_SIZE=5242880
OCR_SUPPORTED_FORMATS=jpg,jpeg,png,pdf
```

## 🔧 API Endpoints

### Document Upload
```http
POST /api/verification/upload-documents
Content-Type: multipart/form-data
Authorization: Bearer <token>

Body:
- frontId: File (required)
- backId: File (optional)
```

### Verification Status
```http
GET /api/verification/status
Authorization: Bearer <token>
```

### Verification History
```http
GET /api/verification/history
Authorization: Bearer <token>
```

### Retry Verification
```http
POST /api/verification/retry
Authorization: Bearer <token>
```

## 💾 Database Schema

### verification_documents
```sql
CREATE TABLE verification_documents (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    front_id_path VARCHAR(500) NOT NULL,
    back_id_path VARCHAR(500) NULL,
    front_ocr_text TEXT NULL,
    back_ocr_text TEXT NULL,
    front_extracted_info JSON NULL,
    back_extracted_info JSON NULL,
    front_confidence DECIMAL(5,2) DEFAULT 0.00,
    back_confidence DECIMAL(5,2) NULL,
    combined_confidence DECIMAL(5,2) DEFAULT 0.00,
    status ENUM('pending_review', 'verified', 'rejected', 'expired') DEFAULT 'pending_review',
    auto_approved BOOLEAN DEFAULT FALSE,
    admin_reviewed_by INT NULL,
    admin_reviewed_at TIMESTAMP NULL,
    admin_notes TEXT NULL,
    processed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

## 🔍 OCR Processing Flow

### 1. File Upload & Validation
- File size check (max 5MB)
- Format validation (JPG, PNG, PDF)
- Security scanning

### 2. Image Preprocessing
- Resize for optimal OCR (max 1200px width)
- Convert to grayscale
- Normalize contrast
- Sharpen for better text recognition

### 3. Text Extraction
- Tesseract OCR processing
- Character whitelist filtering
- Confidence scoring per word/line

### 4. Data Validation
- Extract student ID patterns
- Name matching algorithms
- University information verification
- Cross-reference with user registration

### 5. Decision Making
- **High Confidence (≥70%)**: Auto-approve
- **Low Confidence (<70%)**: Queue for admin review
- **Failed Extraction**: Request re-upload

## 🎯 Confidence Scoring

The system calculates confidence based on:

- **OCR Accuracy (30%)**: Tesseract's text recognition confidence
- **Student ID Match (40%)**: Similarity to registered student ID
- **Name Match (20%)**: Partial name matching algorithm
- **University Detection (10%)**: PLV institution identification

### Confidence Thresholds
- **≥90%**: Excellent - Instant approval
- **70-89%**: Good - Auto-approve with logging
- **50-69%**: Fair - Admin review required
- **<50%**: Poor - Likely rejection

## 🔒 Security Measures

### File Security
- Virus scanning (recommended addition)
- File type validation beyond extension
- Size limits to prevent DoS attacks
- Secure file naming with UUIDs

### Data Protection
- OCR text stored encrypted
- File paths obfuscated
- Automatic cleanup of processed images
- Admin audit trails

### Privacy Compliance
- Minimal data retention
- User consent tracking
- Right to deletion
- Data anonymization options

## 🎨 Frontend Integration

### Verification Page
Access the verification interface at: `/verification.html`

### Key Components
- **File Upload Areas**: Drag & drop support
- **Progress Indicators**: Real-time processing feedback
- **Preview System**: Image/document preview
- **Status Dashboard**: Verification history and status

### JavaScript Integration
```javascript
// Initialize verification manager
const verificationManager = new VerificationManager();

// Handle file upload
document.getElementById('frontIdFile').addEventListener('change', (e) => {
    verificationManager.handleFileSelect(e, 'front');
});
```

## 📊 Admin Dashboard

### Review Queue
- Pending verifications sorted by date
- Confidence scores and extracted data
- Approve/reject with notes
- Bulk actions for efficiency

### Statistics
- Verification success rates
- Average processing times
- Common rejection reasons
- OCR accuracy metrics

## 🧪 Testing

### Manual Testing
1. Upload various document types
2. Test with different image qualities
3. Verify confidence scoring accuracy
4. Test admin review workflow

### Automated Testing
```javascript
// Test OCR service
const ocrService = require('./services/ocrService');
const testResult = await ocrService.processDocument(testImagePath, userInfo);
console.log('OCR Test Result:', testResult);
```

## 🚀 Performance Optimization

### Image Processing
- Resize large images before OCR
- Use Sharp for fast image operations
- Implement caching for repeated processing

### OCR Optimization
- Preprocess images for better accuracy
- Use appropriate Tesseract PSM modes
- Implement character whitelisting

### Database Optimization
- Index frequently queried fields
- Archive old verification records
- Optimize JSON field queries

## 🔧 Troubleshooting

### Common Issues

**OCR Low Accuracy**
- Ensure good image quality
- Check lighting and contrast
- Verify document is not skewed

**File Upload Errors**
- Check file size limits
- Verify supported formats
- Ensure upload directory permissions

**Database Errors**
- Run migration scripts
- Check foreign key constraints
- Verify user permissions

### Debug Mode
Enable detailed logging:
```javascript
// In ocrService.js
console.log('OCR Debug:', {
    confidence: result.confidence,
    extractedText: result.extractedText,
    processingTime: result.processingTime
});
```

## 📈 Future Enhancements

### Planned Features
- **Multi-language Support**: Support for different languages
- **Batch Processing**: Multiple document upload
- **AI Enhancement**: Machine learning for better accuracy
- **Mobile App**: Native mobile integration
- **Blockchain Verification**: Immutable verification records

### Integration Opportunities
- **External APIs**: Government ID verification
- **Biometric Matching**: Face recognition integration
- **Document Templates**: Support for various ID formats
- **Real-time Processing**: WebSocket-based updates

## 📞 Support

For technical support or questions about the OCR implementation:

1. Check the troubleshooting section
2. Review the API documentation
3. Test with the provided sample documents
4. Contact the development team

## 📄 License

This OCR implementation is part of the Booqy platform and follows the same MIT license terms.

---

**Built with ❤️ for the Booqy Platform**
*Empowering secure and automated student verification*
