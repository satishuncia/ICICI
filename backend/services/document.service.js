const fs = require('fs').promises;
const pdf = require('pdf-parse');
const mammoth = require('mammoth');
const XLSX = require('xlsx');
const logger = require('../utils/logger');

class DocumentProcessor {
  async extractText(filePath, fileType) {
    try {
      logger.info('Extracting text from document', { filePath, fileType });

      let text = '';

      switch (fileType) {
        case 'application/pdf':
          text = await this.extractPDF(filePath);
          break;
        case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
        case 'application/msword':
          text = await this.extractDOCX(filePath);
          break;
        case 'text/plain':
          text = await this.extractTXT(filePath);
          break;
        case 'application/vnd.ms-excel':
        case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
          text = await this.extractExcel(filePath);
          break;
        default:
          throw new Error('Unsupported file type');
      }

      logger.info('Text extraction completed', {
        filePath,
        textLength: text.length,
      });

      return text;
    } catch (error) {
      logger.error('Error extracting text', {
        filePath,
        error: error.message,
      });
      throw error;
    }
  }

  async extractPDF(filePath) {
    const dataBuffer = await fs.readFile(filePath);
    const data = await pdf(dataBuffer);
    return data.text;
  }

  async extractDOCX(filePath) {
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value;
  }

  async extractTXT(filePath) {
    return await fs.readFile(filePath, 'utf8');
  }

  async extractExcel(filePath) {
    const workbook = XLSX.readFile(filePath);
    let text = '';

    workbook.SheetNames.forEach((sheetName) => {
      const worksheet = workbook.Sheets[sheetName];
      const json = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      
      text += `\n\n=== Sheet: ${sheetName} ===\n`;
      json.forEach((row) => {
        text += row.join(' | ') + '\n';
      });
    });

    return text;
  }

  // Clean and structure the extracted text
  cleanText(text) {
    return text
      .replace(/\r\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  // Extract key sections from business scenario
  parseBusinessScenario(text) {
    const sections = {
      overview: '',
      requirements: [],
      userStories: [],
      acceptanceCriteria: [],
      technicalDetails: '',
      rawText: text,
    };

    // Simple parsing logic - can be enhanced
    const lines = text.split('\n');
    let currentSection = 'overview';

    for (const line of lines) {
      const lowerLine = line.toLowerCase();
      
      if (lowerLine.includes('requirement') || lowerLine.includes('feature')) {
        currentSection = 'requirements';
      } else if (lowerLine.includes('user story') || lowerLine.includes('as a')) {
        currentSection = 'userStories';
      } else if (lowerLine.includes('acceptance criteria') || lowerLine.includes('given when then')) {
        currentSection = 'acceptanceCriteria';
      } else if (lowerLine.includes('technical') || lowerLine.includes('implementation')) {
        currentSection = 'technicalDetails';
      }

      if (line.trim()) {
        if (currentSection === 'overview' || currentSection === 'technicalDetails') {
          sections[currentSection] += line + '\n';
        } else {
          sections[currentSection].push(line.trim());
        }
      }
    }

    return sections;
  }
}

module.exports = new DocumentProcessor();
